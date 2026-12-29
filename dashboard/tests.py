from io import BytesIO

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from PIL import Image

from portfolio.models import ChatbotRule, ContactInquiry, Profile, Project, ProjectFolder, Service, Skill
from portfolio.tests import SiteTestCase

PROJECT = {'title': 'Shop', 'short_description': 'A shop', 'tech_stack': 'React'}
PAGES = ['', 'profile-skills/', 'projects/', 'services/', 'ai-faq/', 'messages/']


class PortalTests(SiteTestCase):
    def setUp(self):
        super().setUp()
        self.client.force_login(User.objects.create_user('owner', password='right-password-1'))
        self.folder = ProjectFolder.objects.create(name='Web', slug='web')
        self.project = Project.objects.create(**PROJECT)
        self.items = {
            'projects': self.project,
            'folders': self.folder,
            'skills': Skill.objects.create(name='Django'),
            'services': Service.objects.create(title='Site', description='A site'),
            'ai-faq': ChatbotRule.objects.create(question_topic='Price', answer_guideline='Ask'),
            'messages': ContactInquiry.objects.create(name='A', email='a@example.com', message='Hi'),
        }

    def test_pages_render_and_need_a_login(self):
        for page in PAGES:
            response = self.client.get(f'/portal/{page}')
            self.assertEqual(response.status_code, 200, page)
            self.assertNotContains(response, 'onclick=')
        self.client.logout()
        for page in PAGES:
            self.assertRedirects(self.client.get(f'/portal/{page}'), f'/portal/login/?next=/portal/{page}')

    def test_a_link_can_never_delete_or_change_anything(self):
        for kind, item in self.items.items():
            self.assertEqual(self.client.get(f'/portal/{kind}/delete/{item.pk}/').status_code, 405, kind)
            self.assertTrue(type(item).objects.filter(pk=item.pk).exists())
        for path in (f'toggle/project/{self.project.pk}/', f"messages/read/{self.items['messages'].pk}/", 'projects/import-github/'):
            self.assertEqual(self.client.get(f'/portal/{path}').status_code, 405, path)

    def test_delete_buttons_work(self):
        for kind, item in self.items.items():
            self.assertEqual(self.client.post(f'/portal/{kind}/delete/{item.pk}/').status_code, 302, kind)
            self.assertFalse(type(item).objects.filter(pk=item.pk).exists())

    def test_toggle(self):
        url = f'/portal/toggle/project/{self.project.pk}/'
        response = self.client.post(url, headers={'X-Requested-With': 'fetch'})
        self.assertEqual(response.json(), {'on': False, 'label': 'Hidden'})
        self.assertRedirects(self.client.post(url), '/portal/projects/')
        self.assertEqual(self.client.post('/portal/toggle/user/1/').status_code, 404)

    def test_script_links_are_rejected(self):
        self.client.post('/portal/projects/', PROJECT | {'title': 'Bad', 'live_url': 'javascript:alert(1)'})
        self.assertFalse(Project.objects.filter(title='Bad').exists())

    def test_edit_keeps_the_image_and_changes_text(self):
        picture = BytesIO()
        Image.new('RGB', (4, 4)).save(picture, 'PNG')
        url = f'/portal/projects/edit/{self.project.pk}/'
        self.client.post(url, PROJECT | {'image': SimpleUploadedFile('a.png', picture.getvalue(), 'image/png')})
        self.client.post(url, PROJECT | {'title': 'New name', 'folder': self.folder.pk, 'is_featured': 'on'})
        self.project.refresh_from_db()
        self.assertEqual((self.project.title, self.project.folder, self.project.is_featured), ('New name', self.folder, True))
        self.assertTrue(self.project.image)

    def test_uploads_are_checked_by_content(self):
        data = {
            'action': 'update_profile', 'full_name': 'Hari', 'headline': 'Web', 'bio': 'Bio', 'email': 'h@example.com',
        }
        page = SimpleUploadedFile('cv.pdf', b'<html><script>', 'application/pdf')
        self.client.post('/portal/profile-skills/', data | {'resume': page})
        self.assertFalse(Profile.objects.exists())
        self.client.post('/portal/profile-skills/', data | {'resume': SimpleUploadedFile('cv.pdf', b'%PDF-1.7 x', 'application/pdf')})
        self.assertTrue(Profile.objects.get().resume)
        self.client.post('/portal/profile-skills/', data)
        self.assertTrue(Profile.objects.get().resume)
        self.client.post('/portal/profile-skills/', data | {'remove_resume': 'on'})
        self.assertFalse(Profile.objects.get().resume)

    def test_folders_get_unique_addresses(self):
        for name in ('AI!', 'AI?', '???'):
            self.client.post('/portal/folders/create/', {'name': name})
        self.assertEqual(set(ProjectFolder.objects.values_list('slug', flat=True)), {'web', 'ai', 'ai-2', 'folder'})

    def test_add_skill_and_service(self):
        self.client.post('/portal/profile-skills/', {'action': 'add_skill', 'name': 'SQL', 'category': 'database', 'order': '0'})
        self.client.post('/portal/services/', {'title': 'Shop', 'description': 'Sells', 'order': 'abc'})
        self.assertTrue(Skill.objects.filter(name='SQL').exists())
        self.assertFalse(Service.objects.filter(title='Shop').exists())
