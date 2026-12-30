import hashlib

from django.conf import settings

from .models import Profile


def _asset_version():
    """Short hash of our CSS and JS, so browsers refetch them only when they change."""
    digest = hashlib.sha256()
    for path in sorted((settings.BASE_DIR / 'static').glob('*/*')):
        digest.update(path.read_bytes())
    return digest.hexdigest()[:10]


ASSET_VERSION = _asset_version()


def get_site_profile(request):
    """The visible profile, fetched at most once per request."""
    if not hasattr(request, '_site_profile'):
        request._site_profile = Profile.objects.filter(is_visible=True).first()
    return request._site_profile


def site_profile(request):
    """Expose the visible profile to every template (nav, footer, contact info).

    Wrapped in try/except so a missing table or DB hiccup never crashes a page.
    """
    try:
        profile = get_site_profile(request)
    except Exception:
        profile = None
    return {'site_profile': profile, 'asset_version': ASSET_VERSION}
