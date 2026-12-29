from django.db import models


SKILL_DEFAULT_NOTES = {
    'django': ('The framework I reach for when a project needs accounts, a database, and a clean admin area.', 'Back ends & dashboards'),
    'python': ('My main language for server logic, data scripts, APIs, and assistant experiments.', 'Server logic & automation'),
    'html': ('Semantic page structure that stays fast, accessible, and readable for people and search engines.', 'Every web interface'),
    'css': ('Responsive layouts that feel natural on phones and desktops, with motion only where it helps.', 'Layouts & visual polish'),
    'tailwind': ('Utility-first styling kept consistent with custom design tokens and dark/light themes.', 'Design systems & UI'),
    'tailwind css': ('Utility-first styling kept consistent with custom design tokens and dark/light themes.', 'Design systems & UI'),
    'javascript': ('Client-side interactions like live filtering, keyboard shortcuts, and smooth state transitions.', 'Interactive front ends'),
    'htmx': ('Server-rendered interactivity—partial page updates and live forms without heavy JS bundles.', 'Fast dynamic UIs'),
    'postgresql': ('Reliable relational storage for user accounts, content, and structured application data.', 'Production databases'),
    'sql': ('Designing clean schemas and writing queries behind products, messages, and dashboards.', 'Database-backed apps'),
    'git': ('Version control, clean commit history, and safe feature branches across projects.', 'Every project'),
    'react': ('Component-driven interfaces when a screen needs rich client-side state.', 'Single-page apps'),
}

CATEGORY_DEFAULT_NOTES = {
    'frontend': ('Building clear, responsive interfaces that feel snappy on both mobile and desktop.', 'User interfaces'),
    'backend': ('Structuring reliable server logic, authentication, and clean API endpoints.', 'Server & APIs'),
    'database': ('Modeling and querying structured data so apps stay fast and consistent.', 'Data storage'),
    'tools': ('Keeping development, testing, and deployment repeatable and low-friction.', 'Workflow & shipping'),
    'hardware': ('Working close to microcontrollers, sensors, and embedded communication protocols.', 'Embedded prototypes'),
}


class Profile(models.Model):
    full_name = models.CharField(max_length=100)
    headline = models.CharField(max_length=200)
    hero_title = models.CharField(
        max_length=160,
        blank=True,
        default='',
        help_text='Optional main hero statement, e.g. "I build websites that do"',
    )
    hero_highlight = models.CharField(
        max_length=80,
        blank=True,
        default='',
        help_text='Optional italic gold phrase at the end of hero statement, e.g. "real work."',
    )
    bio = models.TextField()
    location = models.CharField(max_length=100, blank=True, default='')
    education = models.CharField(max_length=140, blank=True, default='')
    availability = models.CharField(max_length=100, blank=True, default='Freelance projects')
    profile_image = models.ImageField(upload_to='profile/', blank=True, null=True)
    resume = models.FileField(upload_to='resume/', blank=True, null=True)
    github_username = models.CharField(max_length=100, blank=True)
    linkedin_url = models.URLField(blank=True)
    email = models.EmailField()
    is_visible = models.BooleanField(default=True)
    motion_intro_name = models.CharField(
        max_length=50,
        default="Hari.",
        help_text="Name shown during the opening animation",
    )

    def __str__(self):
        return self.full_name


class Skill(models.Model):
    CATEGORY_CHOICES = [
        ('frontend', 'Frontend'),
        ('backend', 'Backend'),
        ('database', 'Database'),
        ('tools', 'Tools & DevOps'),
        ('hardware', 'Embedded / Hardware'),
    ]

    name = models.CharField(max_length=50)
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='backend')
    description = models.CharField(
        max_length=220,
        blank=True,
        default='',
        help_text='Short human note on how you use this tool',
    )
    used_for = models.CharField(
        max_length=120,
        blank=True,
        default='',
        help_text='e.g. back ends and dashboards',
    )
    is_visible = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'name']

    def __str__(self):
        return f"{self.name} ({self.get_category_display()})"

    @property
    def display_description(self):
        if self.description.strip():
            return self.description.strip()
        key = self.name.strip().lower()
        if key in SKILL_DEFAULT_NOTES:
            return SKILL_DEFAULT_NOTES[key][0]
        return CATEGORY_DEFAULT_NOTES.get(self.category, CATEGORY_DEFAULT_NOTES['backend'])[0]

    @property
    def display_used_for(self):
        if self.used_for.strip():
            return self.used_for.strip()
        key = self.name.strip().lower()
        if key in SKILL_DEFAULT_NOTES:
            return SKILL_DEFAULT_NOTES[key][1]
        return CATEGORY_DEFAULT_NOTES.get(self.category, (None, self.get_category_display()))[1]


class Service(models.Model):
    title = models.CharField(max_length=100)
    description = models.TextField()
    features = models.TextField(
        blank=True,
        default='',
        help_text='Optional bullet points, one per line',
    )
    icon_name = models.CharField(max_length=50, blank=True, help_text="Optional label, e.g. Recommended, Starter")
    is_visible = models.BooleanField(default=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'title']

    def __str__(self):
        return self.title

    @property
    def feature_list(self):
        if not self.features:
            return []
        return [line.strip().lstrip('•-*').strip() for line in self.features.splitlines() if line.strip()]


class ProjectFolder(models.Model):
    name = models.CharField(max_length=50, unique=True)
    slug = models.SlugField(max_length=60, unique=True)
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'name']

    def __str__(self):
        return self.name


class Project(models.Model):
    folder = models.ForeignKey(ProjectFolder, on_delete=models.SET_NULL, null=True, blank=True, related_name='projects')
    title = models.CharField(max_length=150)
    short_description = models.TextField()
    tech_stack = models.CharField(max_length=200, help_text="Comma-separated, e.g. Django, PostgreSQL, Tailwind")
    image = models.ImageField(upload_to='projects/', blank=True, null=True)
    live_url = models.URLField(blank=True)
    github_url = models.URLField(blank=True)
    is_featured = models.BooleanField(default=False)
    is_visible = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title

    # Small playable demos in templates/portfolio/demos/, matched by project title.
    DEMOS = {
        'haven health': 'booking',
        'kala studio': 'shop',
        'aurelia estates': 'tower',
        'ai lead crm': 'leads',
    }

    @property
    def demo(self):
        return self.DEMOS.get(self.title.strip().lower(), '')

    @property
    def source_url(self):
        return self.github_url.removesuffix('.git')

    @property
    def tech_list(self):
        if not self.tech_stack:
            return []
        raw = self.tech_stack.replace('·', ',').split(',')
        return [item.strip() for item in raw if item.strip()]


class ContactInquiry(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    service_interest = models.CharField(max_length=100, blank=True, default="Not sure yet")
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Inquiry from {self.name}"


class ChatbotRule(models.Model):
    question_topic = models.CharField(max_length=150)
    answer_guideline = models.TextField()
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.question_topic


class ThrottleCounter(models.Model):
    """One visitor's hits on one limited action. The key is a keyed hash."""

    key = models.CharField(max_length=64, unique=True)
    hits = models.PositiveIntegerField(default=0)
    expires_at = models.DateTimeField(db_index=True)

    def __str__(self):
        return self.key[:12]
