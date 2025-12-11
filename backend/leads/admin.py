from django.contrib import admin
from .models import Lead


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'company', 'source', 'status', 'estimated_value', 'owner', 'created_at']
    list_filter = ['status', 'source', 'created_at']
    search_fields = ['name', 'email', 'company', 'description']
    ordering = ['-created_at']
    raw_id_fields = ['owner', 'converted_to_customer']
