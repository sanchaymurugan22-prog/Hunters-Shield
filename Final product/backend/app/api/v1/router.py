from fastapi import APIRouter

from app.api.v1 import analytics, assessments, assistant, health

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(assessments.router)
api_router.include_router(assistant.router)
api_router.include_router(analytics.router)
