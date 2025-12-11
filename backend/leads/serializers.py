from rest_framework import serializers
from .models import Lead
from customers.serializers import CustomerListSerializer


class LeadSerializer(serializers.ModelSerializer):
    """Serializer for Lead model."""
    
    owner_name = serializers.CharField(source='owner.full_name', read_only=True)
    converted_customer = CustomerListSerializer(
        source='converted_to_customer',
        read_only=True
    )
    interactions_count = serializers.SerializerMethodField()

    class Meta:
        model = Lead
        fields = [
            'id', 'owner', 'owner_name', 'name', 'email', 'phone',
            'company', 'source', 'status', 'description', 'estimated_value',
            'converted_to_customer', 'converted_customer', 'interactions_count',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'owner', 'converted_to_customer', 'created_at', 'updated_at']

    def get_interactions_count(self, obj):
        return obj.interactions.count() if hasattr(obj, 'interactions') else 0


class LeadListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for lead list views."""
    
    owner_name = serializers.CharField(source='owner.full_name', read_only=True)

    class Meta:
        model = Lead
        fields = [
            'id', 'name', 'email', 'company', 'source',
            'status', 'estimated_value', 'owner_name', 'created_at'
        ]


class LeadConvertSerializer(serializers.Serializer):
    """Serializer for converting a lead to a customer."""
    
    notes = serializers.CharField(required=False, allow_blank=True)
