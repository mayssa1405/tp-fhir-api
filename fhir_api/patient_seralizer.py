from rest_framework import serializers
from .models import Patient, Observation, Practitioner, Encounter, Condition, MedicationRequest
import datetime

class PatientFHIRSerializer(serializers.ModelSerializer):
    identifier = serializers.UUIDField(read_only=True)
    class Meta:
        model = Patient
        fields = ['id', 'identifier', 'family_name', 'given_name', 'gender', 'birth_date']
        extra_kwargs = {'family_name': {'required': True}, 'given_name': {'required': True}, 'birth_date': {'required': True}}

    def to_representation(self, instance):
        return {
            "resourceType": "Patient",
            "id": str(instance.id),
            "identifier": [{"system": "https://hopital.fr/identifiers", "value": str(instance.identifier)}],
            "name": [{"family": instance.family_name, "given": [instance.given_name]}],
            "gender": instance.gender,
            "birthDate": instance.birth_date.isoformat()
        }

    def to_internal_value(self, data):
        family = data.get('family_name')
        given = data.get('given_name')
        if not family and 'name' in data:
            names = data.get('name', [])
            if isinstance(names, list) and len(names) > 0:
                family = names[0].get('family')
                given = names[0].get('given', [None])[0]
        
        internal_data = {
            "family_name": family,
            "given_name": given,
            "gender": data.get('gender'),
            "birth_date": data.get('birthDate') or data.get('birth_date')
        }
        return super().to_internal_value({k: v for k, v in internal_data.items() if v is not None})

class PractitionerFHIRSerializer(serializers.ModelSerializer):
    class Meta:
        model = Practitioner
        fields = ['id', 'identifier', 'family_name', 'given_name', 'specialty']
    def to_representation(self, instance):
        return {
            "resourceType": "Practitioner",
            "id": str(instance.id),
            "name": [{"family": instance.family_name, "given": [instance.given_name]}],
            "qualification": [{"code": {"text": instance.specialty}}]
        }

class EncounterFHIRSerializer(serializers.ModelSerializer):
    class Meta:
        model = Encounter
        fields = ['id', 'patient', 'practitioner', 'status', 'start_date', 'end_date']
    def to_representation(self, instance):
        return {
            "resourceType": "Encounter",
            "id": str(instance.id),
            "status": instance.status,
            "subject": {"reference": f"Patient/{instance.patient.id}"},
            "participant": [{"individual": {"display": f"Dr. {instance.practitioner.family_name}"}}] if instance.practitioner else [],
            "period": {"start": instance.start_date.isoformat()}
        }

class ObservationFHIRSerializer(serializers.ModelSerializer):
    class Meta:
        model = Observation
        fields = ['id', 'patient', 'observation_type', 'value', 'unit', 'effective_date']
    
    def to_internal_value(self, data):
        # Support both 'patient' (direct ID) and 'patient_id' (from previous frontend version)
        patient = data.get('patient') or data.get('patient_id')
        val = data.get('value') or data.get('valueQuantity', {}).get('value')
        unit = data.get('unit') or data.get('valueQuantity', {}).get('unit')
        
        internal_data = {
            "patient": patient,
            "observation_type": data.get('observation_type'),
            "value": val,
            "unit": unit,
            "effective_date": data.get('effective_date') or data.get('effectiveDateTime')
        }
        return super().to_internal_value({k: v for k, v in internal_data.items() if v is not None})

    def to_representation(self, instance):
        return {
            "resourceType": "Observation",
            "id": str(instance.id),
            "status": "final",
            "code": {"text": instance.get_observation_type_display()},
            "subject": {"reference": f"Patient/{instance.patient.id}"},
            "valueQuantity": {"value": float(instance.value), "unit": instance.unit},
            "effectiveDateTime": instance.effective_date.isoformat()
        }

class ConditionFHIRSerializer(serializers.ModelSerializer):
    class Meta:
        model = Condition
        fields = ['id', 'patient', 'code', 'clinical_status', 'onset_date', 'note']
    def to_representation(self, instance):
        return {
            "resourceType": "Condition",
            "id": str(instance.id),
            "code": {"text": instance.code},
            "subject": {"reference": f"Patient/{instance.patient.id}"},
            "clinicalStatus": {"coding": [{"code": instance.clinical_status}]}
        }

class MedicationRequestFHIRSerializer(serializers.ModelSerializer):
    class Meta:
        model = MedicationRequest
        fields = ['id', 'patient', 'requester', 'medication_name', 'status', 'authored_on']
    def to_representation(self, instance):
        return {
            "resourceType": "MedicationRequest",
            "id": str(instance.id),
            "medicationCodeableConcept": {"text": instance.medication_name},
            "subject": {"reference": f"Patient/{instance.patient.id}"}
        }