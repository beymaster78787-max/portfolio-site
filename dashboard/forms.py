"""Validation for everything the portal saves.

URL fields only accept http(s), so a "javascript:" link can never reach the site.
"""
from pathlib import PurePath

from django import forms
from django.core.validators import RegexValidator

from portfolio.models import ChatbotRule, Profile, Project, ProjectFolder, Service, Skill

# Vercel rejects request bodies above 4.5 MB, so stop a little below that.
MAX_UPLOAD_BYTES = 4 * 1024 * 1024
RESUME_SIGNATURES = {
    '.pdf': b'%PDF-',
    '.doc': b'\xd0\xcf\x11\xe0',
    '.docx': b'PK\x03\x04',
}


def check_size(upload):
    if upload and getattr(upload, 'size', 0) > MAX_UPLOAD_BYTES:
        raise forms.ValidationError('Choose a file smaller than 4 MB.')


def check_image(upload):
    # content_type exists only on a new upload; Pillow set .image after decoding it.
    if upload and hasattr(upload, 'content_type'):
        check_size(upload)
        if upload.image.format not in ('JPEG', 'PNG', 'WEBP'):
            raise forms.ValidationError('Use a JPG, PNG or WebP image.')
    return upload


class ProfileForm(forms.ModelForm):
    github_username = forms.CharField(
        required=False,
        validators=[RegexValidator(r'^[A-Za-z0-9-]{1,39}$', 'Enter only the GitHub username.')],
    )

    class Meta:
        model = Profile
        fields = [
            'full_name', 'motion_intro_name', 'headline', 'hero_title', 'hero_highlight',
            'bio', 'location', 'education', 'availability', 'email', 'github_username',
            'linkedin_url', 'profile_image', 'resume',
        ]

    def clean_profile_image(self):
        return check_image(self.cleaned_data.get('profile_image'))

    def clean_resume(self):
        upload = self.cleaned_data.get('resume')
        if upload and hasattr(upload, 'content_type'):
            check_size(upload)
            signature = RESUME_SIGNATURES.get(PurePath(upload.name).suffix.lower())
            start = upload.read(8)
            upload.seek(0)
            if not signature or not start.startswith(signature):
                raise forms.ValidationError('Upload the resume as a PDF, DOC or DOCX file.')
        return upload


class SkillForm(forms.ModelForm):
    class Meta:
        model = Skill
        fields = ['name', 'category', 'description', 'used_for', 'order']


class ProjectForm(forms.ModelForm):
    class Meta:
        model = Project
        fields = [
            'folder', 'title', 'short_description', 'tech_stack', 'image',
            'live_url', 'github_url', 'is_featured',
        ]

    def clean_image(self):
        return check_image(self.cleaned_data.get('image'))


class ServiceForm(forms.ModelForm):
    class Meta:
        model = Service
        fields = ['title', 'description', 'features', 'icon_name', 'order']


class FolderForm(forms.ModelForm):
    class Meta:
        model = ProjectFolder
        fields = ['name']


class RuleForm(forms.ModelForm):
    class Meta:
        model = ChatbotRule
        fields = ['question_topic', 'answer_guideline']
