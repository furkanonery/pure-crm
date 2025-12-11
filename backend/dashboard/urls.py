from django.urls import path
from .views import DashboardStatsView, DashboardChartsView, RecentActivityView

urlpatterns = [
    path('stats/', DashboardStatsView.as_view(), name='dashboard_stats'),
    path('charts/', DashboardChartsView.as_view(), name='dashboard_charts'),
    path('recent/', RecentActivityView.as_view(), name='recent_activity'),
]
