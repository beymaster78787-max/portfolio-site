class ContentSecurityPolicyMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        # Allows your site, Google Fonts, and Cloudinary images.
        # 'unsafe-eval' is needed by HTMX for the hx-on attributes.
        response['Content-Security-Policy'] = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval'; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com; "
            "img-src 'self' data: https://res.cloudinary.com https://*.github.com https://*.githubusercontent.com; "
            "connect-src 'self' https://api.github.com;"
        )
        return response