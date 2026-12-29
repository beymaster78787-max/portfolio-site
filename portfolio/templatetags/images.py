from django import template

register = template.Library()


@register.filter
def sized(url, width):
    """Ask Cloudinary for a resized, modern-format copy. Other URLs pass through."""
    marker = '/image/upload/'
    if 'res.cloudinary.com' not in url or marker not in url:
        return url
    return url.replace(marker, f'{marker}f_auto,q_auto,c_limit,w_{int(width)}/', 1)
