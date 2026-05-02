from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

router = DefaultRouter()
router.register(r'patients', views.PatientViewSet)
router.register(r'observations', views.ObservationViewSet)
router.register(r'practitioners', views.PractitionerViewSet)
router.register(r'encounters', views.EncounterViewSet)
router.register(r'conditions', views.ConditionViewSet)
router.register(r'medications', views.MedicationRequestViewSet)

urlpatterns = [
    path('api/', include(router.urls)),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
]