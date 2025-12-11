from django.contrib import admin
from .models import Customer


@admin.register(Customer)
class CustomerAdmin(admin.ModelAdmin):
    list_display = ['name', 'email', 'company', 'status', 'owner', 'created_at']
    list_filter = ['status', 'industry', 'created_at']
    search_fields = ['name', 'email', 'company', 'notes']
    ordering = ['-created_at']
    raw_id_fields = ['owner']
