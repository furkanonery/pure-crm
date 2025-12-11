"""
Celery configuration for CRM project.
"""

import os
from celery import Celery
from celery.schedules import crontab

# Set the default Django settings module for the 'celery' program.
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'crm.settings')

app = Celery('crm')

# Using a string here means the worker doesn't have to serialize
# the configuration object to child processes.
app.config_from_object('django.conf:settings', namespace='CELERY')

# Load task modules from all registered Django apps.
app.autodiscover_tasks()

# Celery Beat Schedule
app.conf.beat_schedule = {
    'daily-lead-report': {
        'task': 'leads.tasks.daily_lead_report',
        'schedule': crontab(hour=8, minute=0),  # Run every day at 8:00 AM
    },
    'weekly-customer-summary': {
        'task': 'customers.tasks.weekly_customer_summary',
        'schedule': crontab(hour=9, minute=0, day_of_week=1),  # Every Monday at 9:00 AM
    },
}


@app.task(bind=True, ignore_result=True)
def debug_task(self):
    print(f'Request: {self.request!r}')
