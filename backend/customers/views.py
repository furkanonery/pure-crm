from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter

from .models import Customer
from .serializers import CustomerSerializer, CustomerListSerializer
from .tasks import send_email_to_customer


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Custom permission to only allow owners of an object or admins to access it.
    """
    def has_object_permission(self, request, view, obj):
        return obj.owner == request.user or request.user.is_staff


class CustomerViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Customer CRUD operations.
    
    list: Get all customers (filtered by owner unless admin)
    create: Create a new customer
    retrieve: Get a specific customer
    update: Update a customer
    partial_update: Partially update a customer
    destroy: Delete a customer
    """
    serializer_class = CustomerSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['status', 'company', 'industry']
    search_fields = ['name', 'email', 'company', 'notes']
    ordering_fields = ['name', 'company', 'created_at', 'updated_at', 'status']
    ordering = ['-created_at']

    def get_queryset(self):
        """Return customers owned by the user, or all if admin."""
        if self.request.user.is_staff:
            return Customer.objects.all()
        return Customer.objects.filter(owner=self.request.user)

    def get_serializer_class(self):
        if self.action == 'list':
            return CustomerListSerializer
        return CustomerSerializer

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=['post'])
    def send_email(self, request, pk=None):
        """Send an email to the customer."""
        customer = self.get_object()
        subject = request.data.get('subject', 'Hello from CRM')
        message = request.data.get('message', '')
        
        if not message:
            return Response(
                {"error": "Message is required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Queue the email task
        send_email_to_customer.delay(
            customer_id=customer.id,
            subject=subject,
            message=message
        )
        
        return Response({
            "message": f"Email queued for {customer.email}"
        }, status=status.HTTP_202_ACCEPTED)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get customer statistics."""
        queryset = self.get_queryset()
        
        stats = {
            'total': queryset.count(),
            'active': queryset.filter(status='active').count(),
            'inactive': queryset.filter(status='inactive').count(),
            'prospect': queryset.filter(status='prospect').count(),
            'churned': queryset.filter(status='churned').count(),
        }
        
        return Response(stats)
