from django.shortcuts import render, redirect
from django.contrib import messages
from .models import Profile, Skill, Service, ProjectFolder, Project, ContactInquiry
import os
from django.http import HttpResponse
from django.utils.html import escape
from google import genai
from .models import ChatbotRule
import urllib.request
import json

def home_view(request):
    profile = Profile.objects.filter(is_visible=True).first()
    skills = Skill.objects.filter(is_visible=True)
    featured_projects = Project.objects.filter(is_visible=True, is_featured=True)
    services = Service.objects.filter(is_visible=True)
    github_repos = []
    if profile and profile.github_username:
       try:
           url = f'https://api.github.com/users/{profile.github_username}/repos?sort=updated&per_page=3'
           req = urllib.request.Request(url, headers={'User-Agent': 'Django-Portfolio'})
           with urllib.request.urlopen(req, timeout=5) as response:
            github_repos = json.loads(response.read().decode('utf-8'))
       except Exception:
           github_repos = []
    

    context = {
        'profile': profile,
        'skills': skills,
        'featured_projects': featured_projects,
        'services': services,
    }
    return render(request, 'portfolio/home.html', context)


def projects_view(request):
    folders = ProjectFolder.objects.all()
    selected_folder_slug = request.GET.get('folder', 'all')

    projects = Project.objects.filter(is_visible=True)
    if selected_folder_slug and selected_folder_slug != 'all':
        projects = projects.filter(folder__slug=selected_folder_slug)

    context = {
        'folders': folders,
        'projects': projects,
        'selected_folder': selected_folder_slug,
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
                return render(request, 'portfolio/partials/contact_success.html')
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

    # 1. Gather live data from PostgreSQL
    profile = Profile.objects.filter(is_visible=True).first()
    skills = Skill.objects.filter(is_visible=True)
    services = Service.objects.filter(is_visible=True)
    projects = Project.objects.filter(is_visible=True)
    rules = ChatbotRule.objects.filter(is_active=True)

    # 2. Build the system context from your database
    context_lines = [
        "You are the helpful AI assistant for a developer portfolio.",
        "Answer visitor questions concisely, politely, and only using the facts below.",
        "Do not invent pricing—if asked about cost, invite them to use the Contact form.",
    ]

    if profile:
        context_lines.append(f"Owner: {profile.full_name} — {profile.headline}")
        context_lines.append(f"Bio: {profile.bio}")
        context_lines.append(f"Contact Email: {profile.email}")

    if skills.exists():
        skill_list = ", ".join(s.name for s in skills)
        context_lines.append(f"Skills: {skill_list}")

    if services.exists():
        service_list = "; ".join(f"{s.title}: {s.description}" for s in services)
        context_lines.append(f"Services Provided (no public pricing): {service_list}")

    if projects.exists():
        project_list = "; ".join(f"{p.title} ({p.tech_stack})" for p in projects[:10])
        context_lines.append(f"Projects: {project_list}")

    if rules.exists():
        faq_list = "\n".join(f"- {r.question_topic}: {r.answer_guideline}" for r in rules)
        context_lines.append(f"FAQ Rules:\n{faq_list}")

    system_prompt = "\n".join(context_lines)

    # 3. Call Gemini API
    try:
        api_key = os.getenv('GEMINI_API_KEY', '').strip()
        client = genai.Client(api_key=api_key)
        response = client.models.generate_content(
            model='gemini-3.5-flash-lite',
            contents=f"{system_prompt}\n\nVisitor Question: {user_message}",
        )
        reply_text = response.text
    except Exception:
        reply_text = "Sorry, I'm having trouble connecting right now. Please use the Contact page!"

    # 4. Return HTML chat bubbles for HTMX (escaped to prevent HTML/script injection)
    safe_question = escape(user_message)
    safe_reply = escape(reply_text or '').replace('**', '').replace('\n', '<br>')
    html = f"""
    <div class="space-y-2">
      <div class="ml-auto w-fit max-w-[85%] rounded bg-accent px-3.5 py-2 text-xs font-semibold text-on-accent">
        {safe_question}
      </div>
      <div class="mr-auto w-fit max-w-[85%] rounded border border-line bg-bg px-3.5 py-2 text-xs leading-relaxed text-ink">
        {safe_reply}
      </div>
    </div>
    """
    return HttpResponse(html)