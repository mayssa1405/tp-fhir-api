from django.db import models
import uuid

class Patient(models.Model):
    GENDER_CHOICES = [('male','Male'),('female','Female'),('other','Other'),('unknown','Unknown')]
    identifier = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    family_name = models.CharField(max_length=100)
    given_name = models.CharField(max_length=100)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES)
    birth_date = models.DateField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        indexes = [
            models.Index(fields=['identifier']),
            models.Index(fields=['family_name', 'given_name'])
        ]

    def __str__(self):
        return f"{self.family_name} {self.given_name}"

class Practitioner(models.Model):
    identifier = models.UUIDField(default=uuid.uuid4, editable=False, unique=True)
    family_name = models.CharField(max_length=100)
    given_name = models.CharField(max_length=100)
    specialty = models.CharField(max_length=100, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Dr. {self.family_name} ({self.specialty})"

class Encounter(models.Model):
    STATUS_CHOICES = [('planned','Planned'), ('arrived','Arrived'), ('triaged','Triaged'), ('in-progress','In Progress'), ('onleave','On Leave'), ('finished','Finished'), ('cancelled','Cancelled')]
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='encounters')
    practitioner = models.ForeignKey(Practitioner, on_delete=models.SET_NULL, null=True, related_name='encounters')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='finished')
    start_date = models.DateTimeField()
    end_date = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Encounter: {self.patient} - {self.start_date.date()}"

class Observation(models.Model):
    OBS_TYPES = [
        ('blood-pressure','Tension artérielle'),
        ('heart-rate','Fréquence cardiaque'),
        ('temperature','Température corporelle'),
        ('weight','Poids'),
        ('height','Taille')
    ]
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='observations')
    encounter = models.ForeignKey(Encounter, on_delete=models.SET_NULL, null=True, blank=True, related_name='observations')
    observation_type = models.CharField(max_length=50, choices=OBS_TYPES)
    value = models.DecimalField(max_digits=10, decimal_places=2)
    unit = models.CharField(max_length=20)
    effective_date = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=['patient','effective_date'])]

    def __str__(self): 
        return f"{self.patient} - {self.observation_type}: {self.value} {self.unit}"

class Condition(models.Model):
    CLINICAL_STATUS = [('active','Active'), ('recurrence','Recurrence'), ('relapse','Relapse'), ('inactive','Inactive'), ('remission','Remission'), ('resolved','Resolved')]
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='conditions')
    code = models.CharField(max_length=200) # Diagnosis name or code
    clinical_status = models.CharField(max_length=20, choices=CLINICAL_STATUS, default='active')
    onset_date = models.DateField(null=True, blank=True)
    note = models.TextField(blank=True)

    def __str__(self):
        return f"{self.patient} - {self.code}"

class MedicationRequest(models.Model):
    STATUS_CHOICES = [('active','Active'), ('on-hold','On Hold'), ('cancelled','Cancelled'), ('completed','Completed'), ('entered-in-error','Entered in Error'), ('stopped','Stopped'), ('draft','Draft'), ('unknown','Unknown')]
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE, related_name='medications')
    requester = models.ForeignKey(Practitioner, on_delete=models.SET_NULL, null=True, related_name='prescriptions')
    medication_name = models.CharField(max_length=200)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='active')
    authored_on = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.patient} - {self.medication_name}"
