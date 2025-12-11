from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Lead
from .serializers import LeadSerializer, LeadListSerializer, LeadConvertSerializer
from customers.models import Customer


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Custom permission to only allow owners of an object or admins to access it.
    """
    def has_object_permission(self, request, view, obj):
        return obj.owner == request.user or request.user.is_staff


class LeadViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Lead CRUD operations.
    
    list: Get all leads (filtered by owner unless admin)
    create: Create a new lead
    retrieve: Get a specific lead
    update: Update a lead
    partial_update: Partially update a lead
    destroy: Delete a lead
    convert: Convert a lead to a customer
    """
    serializer_class = LeadSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status', 'source', 'company']
    search_fields = ['name', 'email', 'company', 'description']
    ordering_fields = ['name', 'company', 'created_at', 'updated_at', 'status', 'estimated_value']
    ordering = ['-created_at']

    def get_queryset(self):
        """Return leads owned by the user, or all if admin."""
        if self.request.user.is_staff:
            return Lead.objects.all()
        return Lead.objects.filter(owner=self.request.user)

    def get_serializer_class(self):
        if self.action == 'list':
            return LeadListSerializer
        if self.action == 'convert':
            return LeadConvertSerializer
        return LeadSerializer

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=['post'])
    def convert(self, request, pk=None):
        """Convert a lead to a customer."""
        lead = self.get_object()
        
        if lead.converted_to_customer:
            return Response(
                {"error": "Lead has already been converted"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Create customer from lead
        customer = Customer.objects.create(
            owner=lead.owner,
            name=lead.name,
            email=lead.email,
            phone=lead.phone,
            company=lead.company,
            status='active',
            notes=serializer.validated_data.get('notes', '') + f"\nConverted from lead on {lead.created_at}"
        )
        
        # Update lead
        lead.status = 'won'
        lead.converted_to_customer = customer
        lead.save()
        
        return Response({
            "message": "Lead converted successfully",
            "customer_id": customer.id
        }, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get lead statistics."""
        queryset = self.get_queryset()
        
        stats = {
            'total': queryset.count(),
            'new': queryset.filter(status='new').count(),
            'contacted': queryset.filter(status='contacted').count(),
            'qualified': queryset.filter(status='qualified').count(),
            'proposal': queryset.filter(status='proposal').count(),
            'negotiation': queryset.filter(status='negotiation').count(),
            'won': queryset.filter(status='won').count(),
            'lost': queryset.filter(status='lost').count(),
        }
        
        # Calculate conversion rate
        total_closed = stats['won'] + stats['lost']
        stats['conversion_rate'] = (
            round((stats['won'] / total_closed * 100), 2) if total_closed > 0 else 0
        )
        
        # Total estimated value
        from django.db.models import Sum
        total_value = queryset.exclude(
            status__in=['lost']
        ).aggregate(total=Sum('estimated_value'))
        stats['total_pipeline_value'] = total_value['total'] or 0
        
        return Response(stats)

    @action(detail=False, methods=['get'])
    def by_source(self, request):
        """Get leads grouped by source."""
        queryset = self.get_queryset()
        
        from django.db.models import Count
        by_source = queryset.values('source').annotate(
            count=Count('id')
        ).order_by('-count')
        
        return Response(list(by_source))
