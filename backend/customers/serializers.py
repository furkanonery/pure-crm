from rest_framework import serializers
from .models import Customer


class CustomerSerializer(serializers.ModelSerializer):
    """Serializer for Customer model."""
    
    owner_name = serializers.CharField(source='owner.full_name', read_only=True)
    interactions_count = serializers.SerializerMethodField()

    class Meta:
        model = Customer
        fields = [
            'id', 'owner', 'owner_name', 'name', 'email', 'phone',
            'company', 'status', 'notes', 'address', 'website',
            'industry', 'annual_revenue', 'interactions_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'owner', 'created_at', 'updated_at']

    def get_interactions_count(self, obj):
        return obj.interactions.count() if hasattr(obj, 'interactions') else 0


class CustomerListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for customer list views."""
    
    owner_name = serializers.CharField(source='owner.full_name', read_only=True)

    class Meta:
        model = Customer
        fields = [
            'id', 'name', 'email', 'phone', 'company',
            'status', 'owner_name', 'created_at'
        ]
