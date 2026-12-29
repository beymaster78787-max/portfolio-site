from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

from portfolio.throttle import throttle_posts

urlpatterns = [
    # Listed before admin.site.urls so password guessing is limited here too.
    path('admin/login/', throttle_posts('login', limit=10, minutes=15)(admin.site.login)),
    path('admin/', admin.site.urls),
    path('portal/', include('dashboard.urls')),
    path('', include('portfolio.urls')),
]

# Uploaded files come from Cloudinary in production.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
