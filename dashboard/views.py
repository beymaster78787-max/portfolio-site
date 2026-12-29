import json
import logging
import urllib.parse
import urllib.request

from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.core.cache import cache
from django.http import Http404, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils.text import slugify
from django.views.decorators.http import require_POST

from portfolio.models import (
    ChatbotRule,
    ContactInquiry,
    Profile,
    Project,
    ProjectFolder,
    Service,
    Skill,
)

from .forms import FolderForm, ProfileForm, ProjectForm, RuleForm, ServiceForm, SkillForm

logger = logging.getLogger(__name__)


def save_form(request, form, success):
    """Save a valid form, or tell the owner which field to fix."""
    if form.is_valid():
        saved = form.save()
        messages.success(request, success.format(saved))
        return saved
    for field, errors in form.errors.items():
        label = form.fields[field].label or field.replace('_', ' ') if field in form.fields else 'Form'
        messages.error(request, f'{str(label).capitalize()}: {" ".join(errors)}')
    return None


def delete_and_return(request, model, pk, page):
    item = get_object_or_404(model, pk=pk)
    name = str(item)
    item.delete()
    messages.success(request, f'Deleted {name}.')
    return redirect(page)


@login_required
def overview_view(request):
    return render(request, 'dashboard/overview.html', {
        'profile': Profile.objects.first(),
        'project_count': Project.objects.count(),
        'skill_count': Skill.objects.count(),
        'service_count': Service.objects.count(),
        'faq_count': ChatbotRule.objects.count(),
        'unread_count': ContactInquiry.objects.filter(is_read=False).count(),
        'recent_messages': ContactInquiry.objects.all()[:5],
    })


@login_required
def profile_skills_view(request):
    profile = Profile.objects.first()

    if request.method == 'POST':
        if request.POST.get('action') == 'update_profile':
            old_username = profile.github_username if profile else ''
            data = request.POST.copy()
            data['motion_intro_name'] = data.get('motion_intro_name', '').strip() or 'Hari.'
            if data.get('remove_resume') == 'on':
                data['resume-clear'] = 'on'
            saved = save_form(
                request, ProfileForm(data, request.FILES, instance=profile), 'Profile updated.'
            )
            if saved:
                for username in {old_username, saved.github_username}:
                    cache.delete(f'gh_widget_v3_{username.lower()}')
        elif request.POST.get('action') == 'add_skill':
            save_form(request, SkillForm(request.POST), 'Added {}.')
        return redirect('dashboard:profile_skills')

    return render(request, 'dashboard/profile_skills.html', {
        'profile': profile,
        'skills': Skill.objects.all(),
        'categories': Skill.CATEGORY_CHOICES,
    })


@login_required
@require_POST
def edit_skill_view(request, pk):
    save_form(request, SkillForm(request.POST, instance=get_object_or_404(Skill, pk=pk)), 'Updated {}.')
    return redirect('dashboard:profile_skills')


@login_required
def projects_manage_view(request):
    if request.method == 'POST':
        save_form(request, ProjectForm(request.POST, request.FILES), 'Added {}.')
        return redirect('dashboard:projects')

    return render(request, 'dashboard/projects.html', {
        'projects': Project.objects.select_related('folder').all(),
        'folders': ProjectFolder.objects.all(),
    })


@login_required
@require_POST
def edit_project_view(request, pk):
    project = get_object_or_404(Project, pk=pk)
    save_form(request, ProjectForm(request.POST, request.FILES, instance=project), 'Updated {}.')
    return redirect('dashboard:projects')


@login_required
@require_POST
def create_folder_view(request):
    form = FolderForm(request.POST)
    base = slugify(request.POST.get('name', ''))[:50] or 'folder'
    slug, n = base, 2
    while ProjectFolder.objects.filter(slug=slug).exists():
        slug, n = f'{base}-{n}', n + 1
    form.instance.slug = slug
    save_form(request, form, 'Created the folder {}.')
    return redirect('dashboard:projects')


@login_required
@require_POST
def import_github_repos_view(request):
    profile = Profile.objects.first()
    if not profile or not profile.github_username:
        messages.error(request, 'Add your GitHub username in Profile and skills first.')
        return redirect('dashboard:projects')

    username = urllib.parse.quote(profile.github_username.strip(), safe='')
    req = urllib.request.Request(
        f'https://api.github.com/users/{username}/repos?sort=updated&per_page=10',
        headers={'User-Agent': 'Django-Portfolio-Portal'},
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            repos = json.loads(response.read().decode('utf-8'))
    except (OSError, ValueError):
        logger.exception('GitHub import failed')
        messages.error(request, 'GitHub did not answer. Wait a minute and import again.')
        return redirect('dashboard:projects')

    imported = 0
    for repo in repos:
        if repo.get('fork'):
            continue
        homepage = repo.get('homepage') or ''
        _, created = Project.objects.get_or_create(
            github_url=repo['html_url'],
            defaults={
                'title': repo['name'].replace('-', ' ').replace('_', ' ').title(),
                'short_description': repo.get('description') or 'Open-source repository imported from GitHub.',
                'tech_stack': repo.get('language') or 'GitHub',
                'live_url': homepage if homepage.startswith(('https://', 'http://')) else '',
                'is_visible': False,
            },
        )
        imported += created
    messages.success(request, f'Imported {imported} new repositories. They stay hidden until you show them.')
    return redirect('dashboard:projects')


@login_required
def services_manage_view(request):
    if request.method == 'POST':
        save_form(request, ServiceForm(request.POST), 'Added {}.')
        return redirect('dashboard:services')
    return render(request, 'dashboard/services.html', {'services': Service.objects.all()})


@login_required
@require_POST
def edit_service_view(request, pk):
    save_form(request, ServiceForm(request.POST, instance=get_object_or_404(Service, pk=pk)), 'Updated {}.')
    return redirect('dashboard:services')


@login_required
def ai_faq_view(request):
    if request.method == 'POST':
        save_form(request, RuleForm(request.POST), 'Added {}.')
        return redirect('dashboard:ai_faq')
    return render(request, 'dashboard/ai_faq.html', {'rules': ChatbotRule.objects.all()})


@login_required
@require_POST
def edit_faq_view(request, pk):
    save_form(request, RuleForm(request.POST, instance=get_object_or_404(ChatbotRule, pk=pk)), 'Updated {}.')
    return redirect('dashboard:ai_faq')


@login_required
def messages_view(request):
    inquiries = list(ContactInquiry.objects.all())
    selected_id = request.GET.get('id', '')
    selected = next((m for m in inquiries if str(m.pk) == selected_id), None)
    return render(request, 'dashboard/messages.html', {
        'inquiries': inquiries,
        'selected_msg': selected or (inquiries[0] if inquiries else None),
    })


@login_required
@require_POST
def mark_message_read_view(request, pk):
    inquiry = get_object_or_404(ContactInquiry, pk=pk)
    inquiry.is_read = not inquiry.is_read
    inquiry.save(update_fields=['is_read'])
    return redirect(f"{reverse('dashboard:messages')}?id={inquiry.pk}")


TOGGLES = {
    'project': (Project, 'is_visible', 'dashboard:projects', ('Visible', 'Hidden')),
    'featured': (Project, 'is_featured', 'dashboard:projects', ('Featured', 'Standard')),
    'skill': (Skill, 'is_visible', 'dashboard:profile_skills', ('Visible', 'Hidden')),
    'service': (Service, 'is_visible', 'dashboard:services', ('Visible', 'Hidden')),
    'faq': (ChatbotRule, 'is_active', 'dashboard:ai_faq', ('Active', 'Paused')),
    'profile': (Profile, 'is_visible', 'dashboard:overview', ('Visible', 'Hidden')),
}


@login_required
@require_POST
def toggle_visibility_view(request, model_name, pk):
    if model_name not in TOGGLES:
        raise Http404
    model, field, page, labels = TOGGLES[model_name]
    item = get_object_or_404(model, pk=pk)
    value = not getattr(item, field)
    setattr(item, field, value)
    item.save(update_fields=[field])
    if request.headers.get('X-Requested-With') == 'fetch':
        return JsonResponse({'on': value, 'label': labels[0] if value else labels[1]})
    return redirect(page)


@login_required
@require_POST
def delete_message_view(request, pk):
    return delete_and_return(request, ContactInquiry, pk, 'dashboard:messages')


@login_required
@require_POST
def delete_folder_view(request, pk):
    return delete_and_return(request, ProjectFolder, pk, 'dashboard:projects')


@login_required
@require_POST
def delete_project_view(request, pk):
    return delete_and_return(request, Project, pk, 'dashboard:projects')


@login_required
@require_POST
def delete_skill_view(request, pk):
    return delete_and_return(request, Skill, pk, 'dashboard:profile_skills')


@login_required
@require_POST
def delete_service_view(request, pk):
    return delete_and_return(request, Service, pk, 'dashboard:services')


@login_required
@require_POST
def delete_faq_view(request, pk):
    return delete_and_return(request, ChatbotRule, pk, 'dashboard:ai_faq')
