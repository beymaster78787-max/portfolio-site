from django.urls import path
from . import views

app_name = 'portfolio'

urlpatterns = [
    path('', views.home_view, name='home'),
    path('projects/', views.projects_view, name='projects'),
    path('services/', views.services_view, name='services'),
    path('contact/', views.contact_view, name='contact'),
    path('api/ask-ai/', views.ask_ai_view, name='ask_ai'),
    path('api/github-activity/', views.github_activity_view, name='github_activity'),
]
