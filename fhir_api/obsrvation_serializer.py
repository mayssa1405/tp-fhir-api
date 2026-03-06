from fhir.resources.observation import Observation as FHIRObservation
class ObservationFHIRSerializer(serializers.ModelSerializer):
    patient_id =serializers.PrimaryKeyRelatedField(queryset=Patient.objects.all(),
    source='patient', write_only=True)
class Meta:
    model = Observation
    fields =['id','patient_id','observation_type','value','unit','effective_date']
def to_representation(self, instance):
    loinc = {'blood-pressure':'85354-9','heart-rate':'8867-4','temperature':'8310-5','weight':'29463-7','height':'8302-2'}
    return {
        "resourceType":"Observation","id":str(instance.id),"status":"final","code":{"coding":[{"system":"http://loinc.org","code":loinc.get(instance.observation_type,'unknown'),"display":instance.get_observation_type_display()}]},"subject":{"reference":f"Patient/{instance.patient.id}","display":f"{instance.patient.family_name} {instance.patient.given_name}"},"effectiveDateTime":instance.effective_date.isoformat(),"valueQuantity":{"value":float(instance.value),"unit":instance.unit,"system":"http://unitsofmeasure.org","code":instance.unit},
"issued":instance.created_at.isoformat()
}