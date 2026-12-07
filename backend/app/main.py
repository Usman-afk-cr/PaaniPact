from app.routers.aquacrop import router as aquacrop_router
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import engine
from app.routers import auth, tubewells, weather
from app.routers.availability import router as availability_router
from app.routers.bookings import router as bookings_router
from app.routers.sharing import router as sharing_router
from app.routers.crop_profiles import router as crop_profiles_router

app = FastAPI(
    title="PaaniPact API",
    description="Smart Tubewell Discovery and Water Coordination Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://paanipact-dev.vercel.app",
        "https://paanipact-final.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(weather.router)
app.include_router(tubewells.router)
app.include_router(availability_router)
app.include_router(bookings_router)
app.include_router(sharing_router)
app.include_router(aquacrop_router)
app.include_router(crop_profiles_router)

@app.get("/")
def home():
    return {
        "message": "Welcome to PaaniPact API",
        "status": "Running"
    }

@app.get("/db-check")
def database_check():
    try:
        with engine.connect() as connection:
            result = connection.execute(text("SELECT DB_NAME()"))
            database_name = result.scalar()

        return {
            "status": "Connected",
            "database": database_name
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Database connection failed"
        )

