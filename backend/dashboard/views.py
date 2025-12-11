from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Sum
from django.utils import timezone
from datetime import timedelta

from customers.models import Customer
from leads.models import Lead
from interactions.models import Interaction


class DashboardStatsView(APIView):
    """Dashboard statistics endpoint."""
    
    permission_classes = [IsAuthenticated]

    def get_queryset_filters(self, request):
        """Get base querysets filtered by user unless admin."""
        if request.user.is_staff:
            return {
                'customers': Customer.objects.all(),
                'leads': Lead.objects.all(),
                'interactions': Interaction.objects.all(),
            }
        return {
            'customers': Customer.objects.filter(owner=request.user),
            'leads': Lead.objects.filter(owner=request.user),
            'interactions': Interaction.objects.filter(user=request.user),
        }

    def get(self, request):
        qs = self.get_queryset_filters(request)
        
        # Customer stats
        customer_stats = {
            'total': qs['customers'].count(),
            'active': qs['customers'].filter(status='active').count(),
            'new_this_month': qs['customers'].filter(
                created_at__gte=timezone.now().replace(day=1, hour=0, minute=0, second=0)
            ).count(),
        }
        
        # Lead stats
        lead_stats = {
            'total': qs['leads'].count(),
            'new': qs['leads'].filter(status='new').count(),
            'won': qs['leads'].filter(status='won').count(),
            'lost': qs['leads'].filter(status='lost').count(),
        }
        
        # Conversion rate
        total_closed = lead_stats['won'] + lead_stats['lost']
        lead_stats['conversion_rate'] = (
            round((lead_stats['won'] / total_closed * 100), 2)
            if total_closed > 0 else 0
        )
        
        # Pipeline value
        pipeline_value = qs['leads'].exclude(
            status__in=['won', 'lost']
        ).aggregate(total=Sum('estimated_value'))
        lead_stats['pipeline_value'] = pipeline_value['total'] or 0
        
        # Interaction stats
        interaction_stats = {
            'total': qs['interactions'].count(),
            'this_week': qs['interactions'].filter(
                created_at__gte=timezone.now() - timedelta(days=7)
            ).count(),
            'pending': qs['interactions'].filter(is_completed=False).count(),
        }
        
        return Response({
            'customers': customer_stats,
            'leads': lead_stats,
            'interactions': interaction_stats,
        })


class DashboardChartsView(APIView):
    """Dashboard charts data endpoint."""
    
    permission_classes = [IsAuthenticated]

    def get_queryset_filters(self, request):
        if request.user.is_staff:
            return {
                'customers': Customer.objects.all(),
                'leads': Lead.objects.all(),
                'interactions': Interaction.objects.all(),
            }
        return {
            'customers': Customer.objects.filter(owner=request.user),
            'leads': Lead.objects.filter(owner=request.user),
            'interactions': Interaction.objects.filter(user=request.user),
        }

    def get(self, request):
        qs = self.get_queryset_filters(request)
        
        # Leads by status
        leads_by_status = list(
            qs['leads'].values('status').annotate(count=Count('id'))
        )
        
        # Leads by source
        leads_by_source = list(
            qs['leads'].values('source').annotate(count=Count('id'))
        )
        
        # Customers by status
        customers_by_status = list(
            qs['customers'].values('status').annotate(count=Count('id'))
        )
        
        # Interactions by type
        interactions_by_type = list(
            qs['interactions'].values('interaction_type').annotate(count=Count('id'))
        )
        
        # Activity timeline (last 30 days)
        thirty_days_ago = timezone.now() - timedelta(days=30)
        
        # Leads created per day
        leads_timeline = list(
            qs['leads'].filter(created_at__gte=thirty_days_ago)
            .extra({'date': "date(created_at)"})
            .values('date')
            .annotate(count=Count('id'))
            .order_by('date')
        )
        
        # Interactions per day
        interactions_timeline = list(
            qs['interactions'].filter(created_at__gte=thirty_days_ago)
            .extra({'date': "date(created_at)"})
            .values('date')
            .annotate(count=Count('id'))
            .order_by('date')
        )
        
        return Response({
            'leads_by_status': leads_by_status,
            'leads_by_source': leads_by_source,
            'customers_by_status': customers_by_status,
            'interactions_by_type': interactions_by_type,
            'leads_timeline': leads_timeline,
            'interactions_timeline': interactions_timeline,
        })


class RecentActivityView(APIView):
    """Recent activity endpoint."""
    
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.is_staff:
            interactions = Interaction.objects.all()[:10]
            leads = Lead.objects.all()[:5]
            customers = Customer.objects.all()[:5]
        else:
            interactions = Interaction.objects.filter(user=request.user)[:10]
            leads = Lead.objects.filter(owner=request.user)[:5]
            customers = Customer.objects.filter(owner=request.user)[:5]
        
        recent_interactions = [
            {
                'id': i.id,
                'type': 'interaction',
                'interaction_type': i.interaction_type,
                'subject': i.subject,
                'contact': i.customer.name if i.customer else (i.lead.name if i.lead else None),
                'created_at': i.created_at,
            }
            for i in interactions
        ]
        
        recent_leads = [
            {
                'id': l.id,
                'type': 'lead',
                'name': l.name,
                'status': l.status,
                'created_at': l.created_at,
            }
            for l in leads
        ]
        
        recent_customers = [
            {
                'id': c.id,
                'type': 'customer',
                'name': c.name,
                'status': c.status,
                'created_at': c.created_at,
            }
            for c in customers
        ]
        
        return Response({
            'interactions': recent_interactions,
            'leads': recent_leads,
            'customers': recent_customers,
        })
