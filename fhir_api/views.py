from django.shortcuts import render
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters import rest_framework as filters
from .models import Patient, Observation
from .serializers import PatientFHIRSerializer, ObservationFHIRSerializer
from rest_framework.permissions import IsAuthenticated


class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all().order_by('-created_at')
    serializer_class = PatientFHIRSerializer
    filter_backends = [filters.DjangoFilterBackend]
    filterset_fields = ['gender', 'family_name']
    permission_classes = [IsAuthenticated]

    @action(detail=True, methods=['get'])
    def observations(self, request, pk=None):
        obs = self.get_object().observations.all()
        if date_from := request.query_params.get('date_from'):
            obs = obs.filter(effective_date__gte=date_from)
        if date_to := request.query_params.get('date_to'):
            obs = obs.filter(effective_date__lte=date_to)
        return Response(ObservationFHIRSerializer(obs, many=True).data)


class ObservationViewSet(viewsets.ModelViewSet):
    queryset = Observation.objects.select_related(
        'patient').all().order_by('-effective_date')
    serializer_class = ObservationFHIRSerializer
    filter_backends = [filters.DjangoFilterBackend]
    filterset_fields = {'patient': ['exact'], 'observation_type': [
        'exact'], 'effective_date': ['gte', 'lte', 'exact'], 'value': ['gte', 'lte']}
