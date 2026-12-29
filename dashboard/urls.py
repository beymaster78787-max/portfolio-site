from django.urls import path
from django.contrib.auth import views as auth_views
from portfolio.throttle import throttle_posts

from . import views

app_name = 'dashboard'

urlpatterns = [
    # Auth
    path(
        'login/',
        throttle_posts('login', limit=10, minutes=15)(
            auth_views.LoginView.as_view(template_name='dashboard/login.html')
        ),
        name='login',
    ),
    path('logout/', auth_views.LogoutView.as_view(next_page='portfolio:home'), name='logout'),

    # Portal Pages
    path('', views.overview_view, name='overview'),
    path('profile-skills/', views.profile_skills_view, name='profile_skills'),
    path('projects/', views.projects_manage_view, name='projects'),
    path('services/', views.services_manage_view, name='services'),
    path('ai-faq/', views.ai_faq_view, name='ai_faq'),
    path('messages/', views.messages_view, name='messages'),

    # Actions (all POST only)
    path('toggle/<str:model_name>/<int:pk>/', views.toggle_visibility_view, name='toggle_visibility'),
    path('projects/import-github/', views.import_github_repos_view, name='import_github'),
    path('projects/edit/<int:pk>/', views.edit_project_view, name='edit_project'),
    path('folders/create/', views.create_folder_view, name='create_folder'),
    path('folders/delete/<int:pk>/', views.delete_folder_view, name='delete_folder'),
    path('projects/delete/<int:pk>/', views.delete_project_view, name='delete_project'),
    path('skills/edit/<int:pk>/', views.edit_skill_view, name='edit_skill'),
    path('skills/delete/<int:pk>/', views.delete_skill_view, name='delete_skill'),
    path('services/edit/<int:pk>/', views.edit_service_view, name='edit_service'),
    path('services/delete/<int:pk>/', views.delete_service_view, name='delete_service'),
    path('ai-faq/edit/<int:pk>/', views.edit_faq_view, name='edit_faq'),
    path('ai-faq/delete/<int:pk>/', views.delete_faq_view, name='delete_faq'),
    path('messages/read/<int:pk>/', views.mark_message_read_view, name='mark_read'),
    path('messages/delete/<int:pk>/', views.delete_message_view, name='delete_message'),
]
