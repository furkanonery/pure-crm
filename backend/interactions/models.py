from django.db import models
from django.conf import settings


class Interaction(models.Model):
    """Interaction model for tracking communications with customers/leads."""
    
    TYPE_CHOICES = [
        ('call', 'Phone Call'),
        ('email', 'Email'),
        ('meeting', 'Meeting'),
        ('note', 'Note'),
        ('task', 'Task'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='interactions'
    )
    customer = models.ForeignKey(
        'customers.Customer',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='interactions'
    )
    lead = models.ForeignKey(
        'leads.Lead',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='interactions'
    )
    interaction_type = models.CharField(
        max_length=20,
        choices=TYPE_CHOICES,
        default='note'
    )
    subject = models.CharField(max_length=200, blank=True)
    notes = models.TextField()
    scheduled_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    is_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['interaction_type']),
            models.Index(fields=['user', 'interaction_type']),
            models.Index(fields=['is_completed']),
        ]

    def __str__(self):
        contact = self.customer or self.lead
        return f"{self.interaction_type} - {contact}"

    def clean(self):
        from django.core.exceptions import ValidationError
        if not self.customer and not self.lead:
            raise ValidationError("An interaction must be associated with either a customer or a lead.")
        if self.customer and self.lead:
            raise ValidationError("An interaction cannot be associated with both a customer and a lead.")

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)
