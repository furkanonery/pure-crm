from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
import logging

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3)
def send_email_to_customer(self, customer_id, subject, message):
    """
    Send an email to a customer.
    
    Args:
        customer_id: ID of the customer
        subject: Email subject
        message: Email message body
    """
    try:
        from .models import Customer
        
        customer = Customer.objects.get(id=customer_id)
        
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[customer.email],
            fail_silently=False,
        )
        
        logger.info(f"Email sent successfully to {customer.email}")
        return {
            'status': 'success',
            'customer_id': customer_id,
            'email': customer.email
        }
        
    except Customer.DoesNotExist:
        logger.error(f"Customer with id {customer_id} not found")
        return {'status': 'error', 'message': 'Customer not found'}
        
    except Exception as exc:
        logger.error(f"Failed to send email: {exc}")
        raise self.retry(exc=exc, countdown=60)


@shared_task
def weekly_customer_summary():
    """
    Generate and send weekly customer summary report.
    """
    from .models import Customer
    from django.contrib.auth import get_user_model
    from django.utils import timezone
    from datetime import timedelta
    
    User = get_user_model()
    
    one_week_ago = timezone.now() - timedelta(days=7)
    
    # Get statistics
    new_customers = Customer.objects.filter(created_at__gte=one_week_ago).count()
    active_customers = Customer.objects.filter(status='active').count()
    total_customers = Customer.objects.count()
    
    summary = f"""
    Weekly Customer Summary Report
    ==============================
    
    New customers this week: {new_customers}
    Total active customers: {active_customers}
    Total customers: {total_customers}
    
    Report generated at: {timezone.now()}
    """
    
    # Send to all staff users
    staff_emails = list(
        User.objects.filter(is_staff=True).values_list('email', flat=True)
    )
    
    if staff_emails:
        send_mail(
            subject='Weekly Customer Summary',
            message=summary,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=staff_emails,
            fail_silently=True,
        )
    
    logger.info("Weekly customer summary sent")
    return {'status': 'success', 'recipients': len(staff_emails)}
