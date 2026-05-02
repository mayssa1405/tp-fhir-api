from django.shortcuts import render
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters import rest_framework as filters
from .models import Patient, Observation, Practitioner, Encounter, Condition, MedicationRequest
from .serializers import (
    PatientFHIRSerializer, 
    ObservationFHIRSerializer, 
    PractitionerFHIRSerializer, 
    EncounterFHIRSerializer,
    ConditionFHIRSerializer,
    MedicationRequestFHIRSerializer
)
from rest_framework.permissions import IsAuthenticated

class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all().order_by('-created_at')
    serializer_class = PatientFHIRSerializer
    filter_backends = [filters.DjangoFilterBackend]
    filterset_fields = ['gender', 'family_name']
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        print(f"DEBUG: Attempting to create patient: {request.data}")
        return super().create(request, *args, **kwargs)

    @action(detail=True, methods=['get'])
    def observations(self, request, pk=None):
        obs = self.get_object().observations.all()
        return Response(ObservationFHIRSerializer(obs, many=True).data)

    @action(detail=True, methods=['get'])
    def conditions(self, request, pk=None):
        conds = self.get_object().conditions.all()
        return Response(ConditionFHIRSerializer(conds, many=True).data)

    @action(detail=True, methods=['get'])
    def encounters(self, request, pk=None):
        encs = self.get_object().encounters.all()
        return Response(EncounterFHIRSerializer(encs, many=True).data)

    @action(detail=True, methods=['get'])
    def medications(self, request, pk=None):
        meds = self.get_object().medications.all()
        return Response(MedicationRequestFHIRSerializer(meds, many=True).data)

class PractitionerViewSet(viewsets.ModelViewSet):
    queryset = Practitioner.objects.all()
    serializer_class = PractitionerFHIRSerializer
    permission_classes = [IsAuthenticated]

class EncounterViewSet(viewsets.ModelViewSet):
    queryset = Encounter.objects.all().order_by('-start_date')
    serializer_class = EncounterFHIRSerializer
    permission_classes = [IsAuthenticated]

class ObservationViewSet(viewsets.ModelViewSet):
    queryset = Observation.objects.select_related('patient').all().order_by('-effective_date')
    serializer_class = ObservationFHIRSerializer
    permission_classes = [IsAuthenticated]

class ConditionViewSet(viewsets.ModelViewSet):
    queryset = Condition.objects.all()
    serializer_class = ConditionFHIRSerializer
    permission_classes = [IsAuthenticated]

class MedicationRequestViewSet(viewsets.ModelViewSet):
    queryset = MedicationRequest.objects.all()
    serializer_class = MedicationRequestFHIRSerializer
    permission_classes = [IsAuthenticated]
