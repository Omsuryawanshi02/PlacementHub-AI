from fastapi import APIRouter

from app.api.v1 import admin, applications, auth, dashboard, interviews, opportunities

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(opportunities.router)
api_router.include_router(applications.router)
api_router.include_router(interviews.router)
api_router.include_router(dashboard.router)
api_router.include_router(admin.router)
