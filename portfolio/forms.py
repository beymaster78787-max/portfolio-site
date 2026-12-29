from django import forms

from .models import ContactInquiry


class ContactForm(forms.ModelForm):
    message = forms.CharField(max_length=4000)
    # Hidden from people; bots that fill in every field give themselves away.
    website = forms.CharField(required=False)

    class Meta:
        model = ContactInquiry
        fields = ['name', 'email', 'service_interest', 'message']
