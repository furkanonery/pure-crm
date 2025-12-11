from rest_framework import serializers
from .models import Interaction


class InteractionSerializer(serializers.ModelSerializer):
    """Serializer for Interaction model."""
    
    user_name = serializers.CharField(source='user.full_name', read_only=True)
    customer_name = serializers.CharField(source='customer.name', read_only=True, allow_null=True)
    lead_name = serializers.CharField(source='lead.name', read_only=True, allow_null=True)
    contact_name = serializers.SerializerMethodField()
    contact_type = serializers.SerializerMethodField()

    class Meta:
        model = Interaction
        fields = [
            'id', 'user', 'user_name', 'customer', 'customer_name',
            'lead', 'lead_name', 'contact_name', 'contact_type',
            'interaction_type', 'subject', 'notes', 'scheduled_at',
            'completed_at', 'is_completed', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'user', 'created_at', 'updated_at']

    def get_contact_name(self, obj):
        if obj.customer:
            return obj.customer.name
        if obj.lead:
            return obj.lead.name
        return None

    def get_contact_type(self, obj):
        if obj.customer:
            return 'customer'
        if obj.lead:
            return 'lead'
        return None

    def validate(self, attrs):
        customer = attrs.get('customer')
        lead = attrs.get('lead')
        
        if not customer and not lead:
            raise serializers.ValidationError(
                "An interaction must be associated with either a customer or a lead."
            )
        if customer and lead:
            raise serializers.ValidationError(
                "An interaction cannot be associated with both a customer and a lead."
            )
        return attrs


class InteractionListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for interaction list views."""
    
    user_name = serializers.CharField(source='user.full_name', read_only=True)
    contact_name = serializers.SerializerMethodField()
    contact_type = serializers.SerializerMethodField()

    class Meta:
        model = Interaction
        fields = [
            'id', 'user_name', 'contact_name', 'contact_type',
            'interaction_type', 'subject', 'is_completed', 'created_at'
        ]

    def get_contact_name(self, obj):
        if obj.customer:
            return obj.customer.name
        if obj.lead:
            return obj.lead.name
        return None

    def get_contact_type(self, obj):
        if obj.customer:
            return 'customer'
        if obj.lead:
            return 'lead'
        return None
