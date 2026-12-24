
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from routes.auth import router as auth_router
from routes.admin import router as admin_router
from routes.videos import router as videos_router
from routes.history import router as history_router
from routes.compress import router as compress_router

app = FastAPI(
    title="StreamVault API",
    version="1.0.0"
)

app.add_middleware(GZipMiddleware, minimum_size=500)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["X-Compression-Stats", "Content-Disposition"]
)

# Register API routes
app.include_router(auth_router)
app.include_router(admin_router)
app.include_router(videos_router)
app.include_router(history_router)
app.include_router(compress_router)


@app.get("/")
def home():
    return {
        "message": "StreamVault Backend is Running",
        "status": "success"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy"
    }
