"""Request limits that hold across serverless instances.

Counts live in the database because Vercel gives every instance its own memory.
If the table is missing or the database is down, the local cache is used, which
is weaker but still slows a flood down.
"""
import hashlib
import hmac
import logging
import time
from datetime import datetime, timedelta, timezone
from functools import wraps

from django.conf import settings
from django.core.cache import cache
from django.db import DatabaseError, transaction
from django.db.models import F
from django.shortcuts import render

from .models import ThrottleCounter

logger = logging.getLogger(__name__)


def client_ip(request):
    if settings.BEHIND_TRUSTED_PROXY:
        forwarded = (
            request.META.get('HTTP_X_REAL_IP')
            or request.META.get('HTTP_X_FORWARDED_FOR', '').split(',')[0]
        ).strip()
        if forwarded:
            return forwarded
    return request.META.get('REMOTE_ADDR', '')


def over_limit(scope, who, limit, minutes):
    """Count one hit and say whether it went past the limit."""
    seconds = minutes * 60
    window = int(time.time() // seconds)
    # Keyed hash, so visitor IP addresses are never stored.
    key = hmac.new(
        settings.SECRET_KEY.encode(),
        f'{scope}|{who}|{window}'.encode(),
        hashlib.sha256,
    ).hexdigest()
    now = datetime.now(timezone.utc)
    try:
        with transaction.atomic():
            _, created = ThrottleCounter.objects.get_or_create(
                key=key, defaults={'expires_at': now + timedelta(seconds=seconds)}
            )
            ThrottleCounter.objects.filter(key=key).update(hits=F('hits') + 1)
            hits = ThrottleCounter.objects.values_list('hits', flat=True).get(key=key)
            if created:
                ThrottleCounter.objects.filter(expires_at__lt=now).delete()
    except DatabaseError:
        logger.warning('Throttle count not saved, using local cache. Has "manage.py migrate" run?', exc_info=True)
        cache.add(key, 0, seconds)
        try:
            hits = cache.incr(key)
        except ValueError:
            hits = 1
    return hits > limit


def throttle_posts(scope, limit, minutes):
    def decorator(view):
        @wraps(view)
        def wrapped(request, *args, **kwargs):
            if request.method == 'POST' and over_limit(scope, client_ip(request), limit, minutes):
                response = render(request, 'too_many.html', {'minutes': minutes}, status=429)
                response['Retry-After'] = str(minutes * 60)
                return response
            return view(request, *args, **kwargs)
        return wrapped
    return decorator
