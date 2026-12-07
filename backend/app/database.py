import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine

base_dir = Path(__file__).resolve()
# Check backend/.env first, then project-root .env if present
for env_file in (base_dir.parents[1] / ".env", base_dir.parents[2] / ".env"):
    if env_file.exists():
        load_dotenv(dotenv_path=env_file, override=False)

database_url = os.getenv("DATABASE_URL")
if not database_url:
    raise RuntimeError("DATABASE_URL environment variable is not set.")

# Normalize legacy postgres:// scheme if present
if database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql://", 1)

engine = create_engine(
    database_url,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=5,
)