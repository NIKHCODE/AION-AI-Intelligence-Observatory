
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.routes.search import router as search_router
from app.api.routes.reports import router as reports_router

from app.api.routes.investigations import router as investigations_router




app = FastAPI(
    title=settings.APP_NAME,
    description="AI-powered intelligence investigation platform",
    version="0.3.1",
    debug=settings.DEBUG,
)

# Allow the local Next.js frontend to communicate with FastAPI.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "application": settings.APP_NAME,
        "environment": settings.APP_ENV,
    }


app.include_router(
    search_router,
    prefix="/api/v1/investigations",
    tags=["Investigations"],
)

app.include_router(
    reports_router,
    prefix="/api/v1/reports",
    tags=["Reports"],
)

app.include_router(
    investigations_router,
    prefix="/api/v1/investigations",
    tags=["Investigation History"],
)
