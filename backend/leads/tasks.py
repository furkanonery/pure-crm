from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
from django.utils import timezone
from datetime import timedelta
import logging

logger = logging.getLogger(__name__)


@shared_task
def daily_lead_report():
    """
    Generate and send daily lead report.
    """
    from .models import Lead
    from django.contrib.auth import get_user_model
    from django.db.models import Count, Sum
    
    User = get_user_model()
    
    today = timezone.now().date()
    yesterday = today - timedelta(days=1)
    
    # Get daily statistics
    new_leads_today = Lead.objects.filter(
        created_at__date=today
    ).count()
    
    new_leads_yesterday = Lead.objects.filter(
        created_at__date=yesterday
    ).count()
    
    # Status breakdown
    status_counts = Lead.objects.values('status').annotate(
        count=Count('id')
    )
    
    # Source breakdown
    source_counts = Lead.objects.values('source').annotate(
        count=Count('id')
    )
    
    # Pipeline value
    pipeline_value = Lead.objects.exclude(
        status__in=['won', 'lost']
    ).aggregate(total=Sum('estimated_value'))
    
    # Build report
    status_str = "\n".join([
        f"  - {item['status']}: {item['count']}"
        for item in status_counts
    ])
    
    source_str = "\n".join([
        f"  - {item['source']}: {item['count']}"
        for item in source_counts
    ])
    
    report = f"""
    Daily Lead Report - {today}
    ============================
    
    New Leads Today: {new_leads_today}
    New Leads Yesterday: {new_leads_yesterday}
    
    Status Breakdown:
{status_str}
    
    Source Breakdown:
{source_str}
    
    Active Pipeline Value: ${pipeline_value['total'] or 0:,.2f}
    
    Report generated at: {timezone.now()}
    """
    
    # Send to all staff users
    staff_emails = list(
        User.objects.filter(is_staff=True).values_list('email', flat=True)
    )
    
    if staff_emails:
        send_mail(
            subject=f'Daily Lead Report - {today}',
            message=report,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=staff_emails,
            fail_silently=True,
        )
    
    logger.info(f"Daily lead report sent to {len(staff_emails)} recipients")
    return {'status': 'success', 'recipients': len(staff_emails)}


@shared_task
def follow_up_reminder():
    """
    Send reminders for leads that haven't been updated in a while.
    """
    from .models import Lead
    from django.core.mail import send_mail
    
    threshold = timezone.now() - timedelta(days=7)
    
    stale_leads = Lead.objects.filter(
        status__in=['new', 'contacted', 'qualified'],
        updated_at__lt=threshold
    ).select_related('owner')
    
    # Group by owner
    owner_leads = {}
    for lead in stale_leads:
        if lead.owner.email not in owner_leads:
            owner_leads[lead.owner.email] = []
        owner_leads[lead.owner.email].append(lead)
    
    # Send reminders
    for email, leads in owner_leads.items():
        lead_list = "\n".join([
            f"  - {lead.name} ({lead.status}): {lead.email}"
            for lead in leads
        ])
        
        message = f"""
        Lead Follow-up Reminder
        =======================
        
        The following leads haven't been updated in over 7 days:
        
{lead_list}
        
        Please review and update these leads.
        """
        
        send_mail(
            subject='Lead Follow-up Reminder',
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[email],
            fail_silently=True,
        )
    
    logger.info(f"Follow-up reminders sent to {len(owner_leads)} users")
    return {'status': 'success', 'users_notified': len(owner_leads)}
