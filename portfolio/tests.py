import re

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.urls import reverse

from .models import Profile, Project, ProjectFolder

PORTAL_PAGES = [
    'dashboard:overview', 'dashboard:profile_skills', 'dashboard:projects',
    'dashboard:services', 'dashboard:ai_faq', 'dashboard:messages',
]
PUBLIC_PAGES = ['portfolio:home', 'portfolio:projects', 'portfolio:services', 'portfolio:contact']


@override_settings(SECURE_SSL_REDIRECT=False)
class PageLoadTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        Profile.objects.create(full_name='Test Person', headline='Dev', bio='Bio', email='t@example.com')
        for i in range(3):
            folder = ProjectFolder.objects.create(name=f'Folder {i}', slug=f'folder-{i}')
            Project.objects.create(
                title=f'Project {i}', short_description='x', tech_stack='Django',
                folder=folder, is_visible=True, is_featured=True,
            )

    def test_home_query_count_does_not_grow_with_projects(self):
        # profile, projects (with folders), skills, services
        with self.assertNumQueries(4):
            self.client.get(reverse('portfolio:home'))

    def test_home_falls_back_to_recent_projects(self):
        Project.objects.update(is_featured=False)
        response = self.client.get(reverse('portfolio:home'))
        self.assertEqual(len(response.context['featured_projects']), 3)

    def test_pages_load_no_third_party_scripts(self):
        def check(name):
            with self.subTest(page=name):
                response = self.client.get(reverse(name))
                self.assertEqual(response.status_code, 200)
                html = response.content.decode()
                self.assertEqual(re.findall(r'<script[^>]+src="https?://[^"]+"', html), [])
                self.assertIn('/static/css/', html)

        for name in PUBLIC_PAGES + ['dashboard:login']:
            check(name)
        self.client.force_login(get_user_model().objects.create_superuser('tester'))
        for name in PORTAL_PAGES:
            check(name)

    def test_linked_static_files_are_served_without_collectstatic(self):
        for name in ['portfolio:home', 'dashboard:login']:
            html = self.client.get(reverse(name)).content.decode()
            urls = re.findall(r'"(/static/[^"]+)"', html)
            self.assertTrue(urls)
            for url in urls:
                with self.subTest(url=url):
                    self.assertEqual(self.client.get(url).status_code, 200)
