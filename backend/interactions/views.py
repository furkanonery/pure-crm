from rest_framework import viewsets, permissions, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from django.utils import timezone

from .models import Interaction
from .serializers import InteractionSerializer, InteractionListSerializer


class IsOwnerOrAdmin(permissions.BasePermission):
    """
    Custom permission to only allow owners of an object or admins to access it.
    """
    def has_object_permission(self, request, view, obj):
        return obj.user == request.user or request.user.is_staff


class InteractionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Interaction CRUD operations.
    
    list: Get all interactions (filtered by user unless admin)
    create: Create a new interaction
    retrieve: Get a specific interaction
    update: Update an interaction
    partial_update: Partially update an interaction
    destroy: Delete an interaction
    """
    serializer_class = InteractionSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrAdmin]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ['interaction_type', 'is_completed', 'customer', 'lead']
    search_fields = ['subject', 'notes']
    ordering_fields = ['created_at', 'scheduled_at', 'interaction_type']
    ordering = ['-created_at']

    def get_queryset(self):
        """Return interactions for the user, or all if admin."""
        if self.request.user.is_staff:
            return Interaction.objects.all()
        return Interaction.objects.filter(user=self.request.user)

    def get_serializer_class(self):
        if self.action == 'list':
            return InteractionListSerializer
        return InteractionSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @action(detail=True, methods=['post'])
    def complete(self, request, pk=None):
        """Mark an interaction as completed."""
        interaction = self.get_object()
        interaction.is_completed = True
        interaction.completed_at = timezone.now()
        interaction.save()
        
        return Response({
            "message": "Interaction marked as completed",
            "completed_at": interaction.completed_at
        })

    @action(detail=False, methods=['get'])
    def recent(self, request):
        """Get recent interactions (last 10)."""
        queryset = self.get_queryset()[:10]
        serializer = InteractionListSerializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def pending(self, request):
        """Get pending (scheduled but not completed) interactions."""
        queryset = self.get_queryset().filter(
            is_completed=False,
            scheduled_at__isnull=False,
            scheduled_at__gte=timezone.now()
        ).order_by('scheduled_at')
        
        serializer = InteractionListSerializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=['get'])
    def stats(self, request):
        """Get interaction statistics."""
        queryset = self.get_queryset()
        
        from django.db.models import Count
        
        stats = {
            'total': queryset.count(),
            'completed': queryset.filter(is_completed=True).count(),
            'pending': queryset.filter(is_completed=False).count(),
        }
        
        # By type
        by_type = queryset.values('interaction_type').annotate(
            count=Count('id')
        )
        stats['by_type'] = {item['interaction_type']: item['count'] for item in by_type}
        
        return Response(stats)
