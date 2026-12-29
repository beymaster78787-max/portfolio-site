import json
from unittest.mock import patch

from django.contrib.auth.models import User
from django.core.cache import cache
from django.db import connection
from django.test import Client, TestCase
from django.urls import reverse

from .models import ContactInquiry, Profile, Project, Service, ThrottleCounter

PLAIN = {
    'STORAGES': {
        'default': {'BACKEND': 'django.core.files.storage.InMemoryStorage'},
        'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
    },
    'SECURE_SSL_REDIRECT': False,
}
NOTE = {'name': 'Asha', 'email': 'asha@example.com', 'message': 'Hello'}
FETCH = {'X-Requested-With': 'fetch'}


class SiteTestCase(TestCase):
    def setUp(self):
        overrides = self.settings(**PLAIN)
        overrides.enable()
        self.addCleanup(overrides.disable)


class PageTests(SiteTestCase):
    pages = ['portfolio:home', 'portfolio:projects', 'portfolio:services', 'portfolio:contact']

    def test_pages_work_with_an_empty_database(self):
        for name in self.pages:
            self.assertEqual(self.client.get(reverse(name)).status_code, 200, name)

    def test_pages_work_with_content_and_have_no_inline_code(self):
        Profile.objects.create(full_name='Hari', headline='Web', bio='Bio', email='h@example.com', github_username='x')
        Project.objects.create(title='Haven Health', short_description='Clinic', tech_stack='React')
        Service.objects.create(title='Site', description='A site', features='One\nTwo')
        for name in self.pages:
            response = self.client.get(reverse(name))
            self.assertNotContains(response, 'onclick=')
            self.assertNotContains(response, 'style="')
            self.assertNotContains(response, '<script>')
        self.assertContains(self.client.get('/'), 'data-booking')

    def test_policy_blocks_inline_and_third_party_scripts(self):
        response = self.client.get('/')
        policy = response['Content-Security-Policy']
        self.assertIn("script-src 'self';", policy)
        self.assertNotIn('unsafe', policy)
        self.assertIn('Permissions-Policy', response)

    def test_unknown_host_is_refused(self):
        self.assertEqual(self.client.get('/', headers={'host': 'evil.vercel.app'}).status_code, 400)


class ContactTests(SiteTestCase):
    url = '/contact/'

    def test_saves_a_message(self):
        response = self.client.post(self.url, NOTE, headers=FETCH)
        self.assertEqual(response.json(), {'ok': True})
        self.assertEqual(ContactInquiry.objects.count(), 1)

    def test_works_without_javascript(self):
        response = self.client.post(self.url, NOTE, follow=True)
        self.assertContains(response, 'Message sent')

    def test_rejects_bad_input(self):
        for change in ({'email': 'nope'}, {'name': 'x' * 101}, {'message': 'x' * 4001}):
            response = self.client.post(self.url, NOTE | change, headers=FETCH)
            self.assertEqual(response.status_code, 400, change.keys())
        self.assertEqual(ContactInquiry.objects.count(), 0)

    def test_bot_trap_saves_nothing(self):
        self.client.post(self.url, NOTE | {'website': 'http://spam.example'}, headers=FETCH)
        self.assertEqual(ContactInquiry.objects.count(), 0)

    def test_limit(self):
        codes = [self.client.post(self.url, NOTE, headers=FETCH).status_code for _ in range(6)]
        self.assertEqual(codes, [200] * 5 + [429])

    def test_still_limited_when_the_table_is_missing(self):
        cache.clear()
        with connection.cursor() as cursor:
            cursor.execute(f'DROP TABLE {ThrottleCounter._meta.db_table}')
        with self.assertLogs('portfolio.throttle'):
            codes = [self.client.post(self.url, NOTE, headers=FETCH).status_code for _ in range(6)]
        self.assertEqual(codes, [200] * 5 + [429])

    def test_needs_csrf_token(self):
        self.assertEqual(Client(enforce_csrf_checks=True).post(self.url, NOTE).status_code, 403)

    def test_visitor_address_is_not_stored(self):
        self.client.post(self.url, NOTE, headers=FETCH)
        self.assertFalse(ThrottleCounter.objects.filter(key__contains='127.0.0.1').exists())


class AssistantTests(SiteTestCase):
    url = '/api/ask-ai/'

    def test_only_accepts_posts_of_reasonable_length(self):
        self.assertEqual(self.client.get(self.url).status_code, 405)
        self.assertEqual(self.client.post(self.url, {'message': 'x' * 401}).status_code, 400)

    @patch('portfolio.views.genai.Client')
    def test_answers_as_json_and_stops_at_the_limit(self, client):
        client.return_value.models.generate_content.return_value.text = '<b>Hi</b>'
        response = self.client.post(self.url, {'message': 'Hello'})
        self.assertEqual(response['Content-Type'], 'application/json')
        self.assertEqual(json.loads(response.content)['answer'], '<b>Hi</b>')
        call = client.return_value.models.generate_content.call_args.kwargs
        self.assertEqual(call['contents'], 'Hello')
        codes = [self.client.post(self.url, {'message': 'Hello'}).status_code for _ in range(8)]
        self.assertEqual(codes[-1], 429)
        self.assertEqual(client.return_value.models.generate_content.call_count, 8)


class LoginTests(SiteTestCase):
    def test_password_guessing_is_limited_on_both_logins(self):
        User.objects.create_user('owner', password='right-password-1')
        for url in ('/portal/login/', '/admin/login/'):
            ThrottleCounter.objects.all().delete()
            codes = [self.client.post(url, {'username': 'owner', 'password': 'x'}).status_code for _ in range(11)]
            self.assertEqual(codes[9:], [200, 429], url)
