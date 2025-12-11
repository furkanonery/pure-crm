from django.contrib import admin
from .models import Interaction


@admin.register(Interaction)
class InteractionAdmin(admin.ModelAdmin):
    list_display = ['id', 'interaction_type', 'subject', 'user', 'customer', 'lead', 'is_completed', 'created_at']
    list_filter = ['interaction_type', 'is_completed', 'created_at']
    search_fields = ['subject', 'notes']
    ordering = ['-created_at']
    raw_id_fields = ['user', 'customer', 'lead']
