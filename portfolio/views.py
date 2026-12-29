from datetime import datetime, timedelta, timezone
import json
import os
import urllib.request

from django.contrib import messages
from django.core.cache import cache
from django.db.models import Q
from django.http import HttpResponse
from django.shortcuts import redirect, render
from django.utils.html import escape
from google import genai

from .models import (
    ChatbotRule,
    ContactInquiry,
    Profile,
    Project,
    ProjectFolder,
    Service,
    Skill,
)


def home_view(request):
    profile = Profile.objects.filter(is_visible=True).first()
    skills = Skill.objects.filter(is_visible=True)
    featured_projects = Project.objects.filter(is_visible=True, is_featured=True)
    if not featured_projects.exists():
        featured_projects = Project.objects.filter(is_visible=True)[:3]
    services = Service.objects.filter(is_visible=True)

    context = {
        'profile': profile,
        'skills': skills,
        'featured_projects': featured_projects,
        'services': services,
    }
    return render(request, 'portfolio/home.html', context)


def github_activity_view(request):
    profile = Profile.objects.filter(is_visible=True).first()
    today = datetime.now(timezone.utc).date()
    default_days = [
        {'date': (today - timedelta(days=(83 - i))).strftime('%b %d'), 'count': 0}
        for i in range(84)
    ]

    if not profile or not profile.github_username.strip():
        return render(request, 'portfolio/partials/github_activity.html', {
            'profile': profile,
            'repo_count': 0,
            'github_repos': [],
            'github_days': default_days,
            'total_events': 0,
            'api_ok': False,
        })

    username = profile.github_username.strip()
    cache_key = f'gh_widget_v2_{username.lower()}'
    cached = cache.get(cache_key)

    if cached is None:
        headers = {'User-Agent': 'Django-Portfolio-Site'}
        repo_count = 0
        github_repos = []
        counts_by_day = {}
        api_ok = False

        try:
            user_req = urllib.request.Request(
                f'https://api.github.com/users/{username}',
                headers=headers,
            )
            with urllib.request.urlopen(user_req, timeout=4) as resp:
                user_data = json.loads(resp.read().decode('utf-8'))
                repo_count = user_data.get('public_repos', 0)
                api_ok = True
        except Exception:
            pass

        try:
            repo_req = urllib.request.Request(
                f'https://api.github.com/users/{username}/repos?sort=updated&per_page=3',
                headers=headers,
            )
            with urllib.request.urlopen(repo_req, timeout=4) as resp:
                raw_repos = json.loads(resp.read().decode('utf-8'))
                github_repos = [
                    {
                        'name': r.get('name', ''),
                        'html_url': r.get('html_url', ''),
                        'description': r.get('description') or '',
                        'language': r.get('language') or '',
                        'stargazers_count': r.get('stargazers_count', 0),
                    }
                    for r in raw_repos
                    if not r.get('fork')
                ][:3]
                api_ok = True
        except Exception:
            pass

        try:
            events_req = urllib.request.Request(
                f'https://api.github.com/users/{username}/events/public?per_page=100',
                headers=headers,
            )
            with urllib.request.urlopen(events_req, timeout=4) as resp:
                events = json.loads(resp.read().decode('utf-8'))
                for ev in events:
                    created_at = ev.get('created_at', '')
                    if created_at:
                        ev_date = datetime.fromisoformat(created_at.replace('Z', '+00:00')).date()
                        counts_by_day[ev_date] = counts_by_day.get(ev_date, 0) + 1
                api_ok = True
        except Exception:
            pass

        github_days = [
            {
                'date': (today - timedelta(days=(83 - i))).strftime('%b %d'),
                'count': counts_by_day.get(today - timedelta(days=(83 - i)), 0),
            }
            for i in range(84)
        ]
        cached = {
            'repo_count': repo_count,
            'github_repos': github_repos,
            'github_days': github_days,
            'total_events': sum(d['count'] for d in github_days),
            'api_ok': api_ok,
        }
        cache.set(cache_key, cached, 600)

    return render(request, 'portfolio/partials/github_activity.html', {
        'profile': profile,
        **cached,
    })


def projects_view(request):
    folders = ProjectFolder.objects.all()
    selected_folder_slug = request.GET.get('folder', 'all')
    search_query = request.GET.get('q', '').strip()

    projects = Project.objects.filter(is_visible=True).select_related('folder')
    if selected_folder_slug and selected_folder_slug != 'all':
        projects = projects.filter(folder__slug=selected_folder_slug)
    if search_query:
        projects = projects.filter(
            Q(title__icontains=search_query)
            | Q(short_description__icontains=search_query)
            | Q(tech_stack__icontains=search_query)
        )

    context = {
        'folders': folders,
        'projects': projects,
        'selected_folder': selected_folder_slug,
        'search_query': search_query,
    }

    if request.headers.get('HX-Request'):
        return render(request, 'portfolio/partials/project_list.html', context)

    return render(request, 'portfolio/projects.html', context)


def services_view(request):
    services = Service.objects.filter(is_visible=True)
    context = {
        'services': services,
    }
    return render(request, 'portfolio/services.html', context)


def contact_view(request):
    services = Service.objects.filter(is_visible=True)
    selected_service = request.GET.get('service', 'Not sure yet')

    if request.method == 'POST':
        name = request.POST.get('name', '').strip()
        email = request.POST.get('email', '').strip()
        service_interest = request.POST.get('service_interest', 'Not sure yet').strip()
        message_text = request.POST.get('message', '').strip()

        if name and email and message_text:
            ContactInquiry.objects.create(
                name=name,
                email=email,
                service_interest=service_interest or 'Not sure yet',
                message=message_text,
            )
            if request.headers.get('HX-Request'):
                return render(request, 'portfolio/partials/contact_success.html', {'sender_name': name})
            messages.success(request, 'Your message has been sent.')
            return redirect('portfolio:contact')
        else:
            if request.headers.get('HX-Request'):
                return render(request, 'portfolio/partials/contact_error.html')
            messages.error(request, 'Please fill in your name, email, and message.')

    context = {
        'services': services,
        'selected_service': selected_service,
    }
    return render(request, 'portfolio/contact.html', context)


def ask_ai_view(request):
    if request.method != 'POST':
        return HttpResponse(status=405)

    user_message = request.POST.get('message', '').strip()
    if not user_message:
        return HttpResponse(
            '<div class="text-xs text-red-400">Please type a question first.</div>'
        )

    profile = Profile.objects.filter(is_visible=True).first()
    skills = Skill.objects.filter(is_visible=True)
    services = Service.objects.filter(is_visible=True)
    projects = Project.objects.filter(is_visible=True)
    rules = ChatbotRule.objects.filter(is_active=True)

    context_lines = [
        "You are the friendly, concise assistant on a developer's personal portfolio.",
        "Sound natural and human—avoid stiff corporate buzzwords or robotic bullet dumps.",
        "Use only the facts below. Never invent prices; if asked about pricing or quotes, invite them to send a quick note via the Contact form.",
    ]

    if profile:
        context_lines.append(f"Owner: {profile.full_name} — {profile.headline}")
        if profile.location:
            context_lines.append(f"Location: {profile.location}")
        if profile.education:
            context_lines.append(f"Background: {profile.education}")
        context_lines.append(f"Bio: {profile.bio}")
        context_lines.append(f"Contact Email: {profile.email}")

    if skills.exists():
        skill_list = ", ".join(s.name for s in skills)
        context_lines.append(f"Skills: {skill_list}")

    if services.exists():
        service_list = "; ".join(f"{s.title}: {s.description}" for s in services)
        context_lines.append(f"Services Provided (no public pricing): {service_list}")

    if projects.exists():
        project_list = "; ".join(f"{p.title} ({p.tech_stack}) — {p.short_description}" for p in projects[:10])
        context_lines.append(f"Projects: {project_list}")

    if rules.exists():
        faq_list = "\n".join(f"- {r.question_topic}: {r.answer_guideline}" for r in rules)
        context_lines.append(f"FAQ Rules:\n{faq_list}")

    system_prompt = "\n".join(context_lines)

    try:
        api_key = os.getenv('GEMINI_API_KEY', '').strip()
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model='gemini-3.5-flash-lite',
            contents=f"{system_prompt}\n\nVisitor Question: {user_message}",
        )
        reply_text = response.text
    except Exception:
        reply_text = "Sorry, I couldn't reach the assistant right now—feel free to send a direct message on the Contact page!"

    safe_question = escape(user_message)
    safe_reply = escape(reply_text or '').replace('**', '').replace('\n', '<br>')
    html = f"""
    <div class="space-y-2.5 fade-up">
      <div class="ml-auto w-fit max-w-[85%] rounded-md bg-accent px-3.5 py-2 text-xs font-semibold text-on-accent">
        {safe_question}
      </div>
      <div class="mr-auto w-fit max-w-[88%] rounded-md border border-line bg-bg px-3.5 py-2.5 text-xs leading-relaxed text-ink">
        {safe_reply}
      </div>
    </div>
    """
    return HttpResponse(html)
