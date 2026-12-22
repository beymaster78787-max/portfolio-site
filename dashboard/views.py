import json
import urllib.request

from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.core.cache import cache
from django.http import HttpResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.utils.text import slugify

from portfolio.models import (
    ChatbotRule,
    ContactInquiry,
    Profile,
    Project,
    ProjectFolder,
    Service,
    Skill,
)


@login_required
def overview_view(request):
    context = {
        'profile': Profile.objects.first(),
        'project_count': Project.objects.count(),
        'visible_project_count': Project.objects.filter(is_visible=True).count(),
        'skill_count': Skill.objects.count(),
        'service_count': Service.objects.count(),
        'faq_count': ChatbotRule.objects.count(),
        'unread_count': ContactInquiry.objects.filter(is_read=False).count(),
        'recent_messages': ContactInquiry.objects.all()[:5],
    }
    return render(request, 'dashboard/overview.html', context)


@login_required
def profile_skills_view(request):
    profile = Profile.objects.first()

    if request.method == 'POST':
        action = request.POST.get('action')

        if action == 'update_profile':
            if not profile:
                profile = Profile()
            old_gh = profile.github_username or ''
            profile.full_name = request.POST.get('full_name', '').strip()
            profile.motion_intro_name = request.POST.get('motion_intro_name', 'Hari.').strip() or 'Hari.'
            profile.headline = request.POST.get('headline', '').strip()
            profile.hero_title = request.POST.get('hero_title', '').strip()
            profile.hero_highlight = request.POST.get('hero_highlight', '').strip()
            profile.bio = request.POST.get('bio', '').strip()
            profile.location = request.POST.get('location', '').strip()
            profile.education = request.POST.get('education', '').strip()
            profile.availability = request.POST.get('availability', '').strip() or 'Freelance projects'
            profile.email = request.POST.get('email', '').strip()
            profile.github_username = request.POST.get('github_username', '').strip()
            profile.linkedin_url = request.POST.get('linkedin_url', '').strip()
            if request.FILES.get('profile_image'):
                profile.profile_image = request.FILES['profile_image']
            if request.POST.get('remove_resume') == 'on':
                profile.resume = None
            if request.FILES.get('resume'):
                profile.resume = request.FILES['resume']
            profile.save()
            if old_gh.lower() != profile.github_username.lower():
                cache.delete(f'gh_widget_v2_{old_gh.lower()}')
                cache.delete(f'gh_widget_v2_{profile.github_username.lower()}')
            messages.success(request, 'Profile updated.')
            return redirect('dashboard:profile_skills')

        elif action == 'add_skill':
            name = request.POST.get('name', '').strip()
            category = request.POST.get('category', 'backend')
            description = request.POST.get('description', '').strip()
            used_for = request.POST.get('used_for', '').strip()
            order = request.POST.get('order', 0) or 0
            if name:
                Skill.objects.create(
                    name=name,
                    category=category,
                    description=description,
                    used_for=used_for,
                    order=int(order),
                )
                messages.success(request, f'Skill "{name}" added.')
            return redirect('dashboard:profile_skills')

    context = {
        'profile': profile,
        'skills': Skill.objects.all(),
        'categories': Skill.CATEGORY_CHOICES,
    }
    return render(request, 'dashboard/profile_skills.html', context)


@login_required
def edit_skill_view(request, pk):
    skill = get_object_or_404(Skill, pk=pk)
    if request.method == 'POST':
        name = request.POST.get('name', '').strip()
        if name:
            skill.name = name
            skill.category = request.POST.get('category', skill.category)
            skill.description = request.POST.get('description', '').strip()
            skill.used_for = request.POST.get('used_for', '').strip()
            skill.order = int(request.POST.get('order', skill.order) or 0)
            skill.save()
            messages.success(request, f'Skill "{skill.name}" updated.')
    return redirect('dashboard:profile_skills')


@login_required
def projects_manage_view(request):
    if request.method == 'POST':
        title = request.POST.get('title', '').strip()
        short_description = request.POST.get('short_description', '').strip()
        tech_stack = request.POST.get('tech_stack', '').strip()
        folder_id = request.POST.get('folder')
        live_url = request.POST.get('live_url', '').strip()
        github_url = request.POST.get('github_url', '').strip()
        is_featured = request.POST.get('is_featured') == 'on'

        if title and short_description:
            folder = ProjectFolder.objects.filter(id=folder_id).first() if folder_id else None
            project = Project.objects.create(
                folder=folder,
                title=title,
                short_description=short_description,
                tech_stack=tech_stack,
                live_url=live_url,
                github_url=github_url,
                is_featured=is_featured,
            )
            if request.FILES.get('image'):
                project.image = request.FILES['image']
                project.save()
            messages.success(request, f'Project "{title}" created.')
        return redirect('dashboard:projects')

    context = {
        'projects': Project.objects.select_related('folder').all(),
        'folders': ProjectFolder.objects.all(),
        'profile': Profile.objects.first(),
    }
    return render(request, 'dashboard/projects.html', context)


@login_required
def edit_project_view(request, pk):
    project = get_object_or_404(Project, pk=pk)
    if request.method == 'POST':
        title = request.POST.get('title', '').strip()
        short_description = request.POST.get('short_description', '').strip()
        if title and short_description:
            folder_id = request.POST.get('folder')
            project.folder = ProjectFolder.objects.filter(id=folder_id).first() if folder_id else None
            project.title = title
            project.short_description = short_description
            project.tech_stack = request.POST.get('tech_stack', '').strip()
            project.live_url = request.POST.get('live_url', '').strip()
            project.github_url = request.POST.get('github_url', '').strip()
            project.is_featured = request.POST.get('is_featured') == 'on'
            if request.FILES.get('image'):
                project.image = request.FILES['image']
            project.save()
            messages.success(request, f'Project "{project.title}" updated.')
    return redirect('dashboard:projects')


@login_required
def create_folder_view(request):
    if request.method == 'POST':
        name = request.POST.get('name', '').strip()
        if name:
            ProjectFolder.objects.get_or_create(name=name, defaults={'slug': slugify(name)})
            messages.success(request, f'Folder "{name}" created.')
    return redirect('dashboard:projects')


@login_required
def import_github_repos_view(request):
    profile = Profile.objects.first()
    if not profile or not profile.github_username:
        messages.error(request, 'Set your GitHub username in Profile & Skills first.')
        return redirect('dashboard:projects')

    url = f'https://api.github.com/users/{profile.github_username.strip()}/repos?sort=updated&per_page=10'
    req = urllib.request.Request(url, headers={'User-Agent': 'Django-Portfolio-Portal'})

    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            repos = json.loads(response.read().decode('utf-8'))
            imported = 0
            for repo in repos:
                if not repo.get('fork'):
                    _, created = Project.objects.get_or_create(
                        github_url=repo['html_url'],
                        defaults={
                            'title': repo['name'].replace('-', ' ').replace('_', ' ').title(),
                            'short_description': repo.get('description') or 'Open-source repository imported from GitHub.',
                            'tech_stack': repo.get('language') or 'GitHub',
                            'live_url': repo.get('homepage') or '',
                            'is_visible': False,
                        }
                    )
                    if created:
                        imported += 1
            cache.delete(f'gh_widget_v2_{profile.github_username.strip().lower()}')
            messages.success(request, f'Imported {imported} new repositories from @{profile.github_username}.')
    except Exception as e:
        messages.error(request, f'GitHub import failed: {e}')

    return redirect('dashboard:projects')


@login_required
def services_manage_view(request):
    if request.method == 'POST':
        title = request.POST.get('title', '').strip()
        description = request.POST.get('description', '').strip()
        features = request.POST.get('features', '').strip()
        icon_name = request.POST.get('icon_name', '').strip()
        order = int(request.POST.get('order', 0) or 0)
        if title and description:
            Service.objects.create(
                title=title,
                description=description,
                features=features,
                icon_name=icon_name,
                order=order,
            )
            messages.success(request, f'Service "{title}" added.')
        return redirect('dashboard:services')

    return render(request, 'dashboard/services.html', {'services': Service.objects.all()})


@login_required
def edit_service_view(request, pk):
    service = get_object_or_404(Service, pk=pk)
    if request.method == 'POST':
        title = request.POST.get('title', '').strip()
        description = request.POST.get('description', '').strip()
        if title and description:
            service.title = title
            service.description = description
            service.features = request.POST.get('features', '').strip()
            service.icon_name = request.POST.get('icon_name', '').strip()
            service.order = int(request.POST.get('order', service.order) or 0)
            service.save()
            messages.success(request, f'Service "{service.title}" updated.')
    return redirect('dashboard:services')


@login_required
def ai_faq_view(request):
    if request.method == 'POST':
        topic = request.POST.get('question_topic', '').strip()
        guideline = request.POST.get('answer_guideline', '').strip()
        if topic and guideline:
            ChatbotRule.objects.create(question_topic=topic, answer_guideline=guideline)
            messages.success(request, 'FAQ rule added.')
        return redirect('dashboard:ai_faq')

    return render(request, 'dashboard/ai_faq.html', {'rules': ChatbotRule.objects.all()})


@login_required
def edit_faq_view(request, pk):
    rule = get_object_or_404(ChatbotRule, pk=pk)
    if request.method == 'POST':
        topic = request.POST.get('question_topic', '').strip()
        guideline = request.POST.get('answer_guideline', '').strip()
        if topic and guideline:
            rule.question_topic = topic
            rule.answer_guideline = guideline
            rule.save()
            messages.success(request, 'FAQ rule updated.')
    return redirect('dashboard:ai_faq')


@login_required
def messages_view(request):
    inquiries = list(ContactInquiry.objects.all())
    selected_id = request.GET.get('id')
    selected_msg = None
    if selected_id and selected_id.isdigit():
        selected_msg = next((m for m in inquiries if m.id == int(selected_id)), None)
    if not selected_msg and inquiries:
        selected_msg = inquiries[0]
    return render(request, 'dashboard/messages.html', {
        'inquiries': inquiries,
        'selected_msg': selected_msg,
    })


@login_required
def mark_message_read_view(request, pk):
    inquiry = get_object_or_404(ContactInquiry, pk=pk)
    inquiry.is_read = not inquiry.is_read
    inquiry.save()
    return redirect(f"/portal/messages/?id={inquiry.pk}")


@login_required
def delete_message_view(request, pk):
    get_object_or_404(ContactInquiry, pk=pk).delete()
    messages.success(request, 'Message deleted.')
    return redirect('dashboard:messages')


@login_required
def toggle_visibility_view(request, model_name, pk):
    model_map = {
        'project': (Project, 'is_visible'),
        'featured': (Project, 'is_featured'),
        'skill': (Skill, 'is_visible'),
        'service': (Service, 'is_visible'),
        'faq': (ChatbotRule, 'is_active'),
        'profile': (Profile, 'is_visible'),
    }
    if model_name not in model_map:
        return HttpResponse(status=400)

    model_cls, field = model_map[model_name]
    obj = get_object_or_404(model_cls, pk=pk)
    new_val = not getattr(obj, field)
    setattr(obj, field, new_val)
    obj.save()

    label = 'Visible' if new_val else 'Hidden'
    if field == 'is_featured':
        label = 'Featured' if new_val else 'Standard'
    elif field == 'is_active':
        label = 'Active' if new_val else 'Paused'

    color = 'bg-[#E8AA42] text-[#111318] border-[#E8AA42]' if new_val else 'bg-[#161920] text-[#8E929B] border-white/15'
    return HttpResponse(
        f'<button hx-post="/portal/toggle/{model_name}/{pk}/" hx-swap="outerHTML" '
        f'class="rounded-full border px-3.5 py-1 text-xs font-semibold transition {color}">{label}</button>'
    )


@login_required
def delete_folder_view(request, pk):
    get_object_or_404(ProjectFolder, pk=pk).delete()
    return redirect('dashboard:projects')


@login_required
def delete_project_view(request, pk):
    get_object_or_404(Project, pk=pk).delete()
    return redirect('dashboard:projects')


@login_required
def delete_skill_view(request, pk):
    get_object_or_404(Skill, pk=pk).delete()
    return redirect('dashboard:profile_skills')


@login_required
def delete_service_view(request, pk):
    get_object_or_404(Service, pk=pk).delete()
    return redirect('dashboard:services')


@login_required
def delete_faq_view(request, pk):
    get_object_or_404(ChatbotRule, pk=pk).delete()
    return redirect('dashboard:ai_faq')
