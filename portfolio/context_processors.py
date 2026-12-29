import os

from .models import Profile

# Changes on every deploy, so browsers fetch new CSS and JS straight away.
ASSET_VERSION = os.getenv('VERCEL_GIT_COMMIT_SHA', 'dev')[:8]


def site_profile(request):
    """Expose the visible profile to every template (nav, footer, contact info).

    Wrapped in try/except so a missing table or DB hiccup never crashes a page.
    """
    try:
        profile = Profile.objects.filter(is_visible=True).first()
    except Exception:
        profile = None
    return {'site_profile': profile, 'asset_version': ASSET_VERSION}
