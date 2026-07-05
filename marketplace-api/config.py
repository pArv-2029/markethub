import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

# ── Render / SQLAlchemy compatibility fix ────────────────────────────────────
# Render's managed Postgres provides a DATABASE_URL that starts with
# "postgres://" — but SQLAlchemy 1.4+ only accepts "postgresql://".
# This one-liner rewrites it transparently.
_db_url = os.getenv("DATABASE_URL", "")
if _db_url.startswith("postgres://"):
    _db_url = _db_url.replace("postgres://", "postgresql://", 1)

class Config:
    # ── Environment ───────────────────────────────────────────────────────────
    # "production" in Render; "development" locally.
    FLASK_ENV = os.getenv("FLASK_ENV", "production")
    DEBUG     = FLASK_ENV == "development"

    # ── Database ──────────────────────────────────────────────────────────────
    SQLALCHEMY_DATABASE_URI        = _db_url
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # ── JWT ───────────────────────────────────────────────────────────────────
    JWT_SECRET_KEY            = os.getenv("JWT_SECRET_KEY")
    JWT_ACCESS_TOKEN_EXPIRES  = timedelta(minutes=50)
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=7)

    # ── File upload ───────────────────────────────────────────────────────────
    MAX_CONTENT_LENGTH = 5 * 1024 * 1024   # 5 MB
    ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp"}

    # ── CORS ──────────────────────────────────────────────────────────────────
    # Allowed CORS origins.
    # Reads from the CORS_ORIGINS env var (comma-separated list).
    # Defaults to the Vercel frontend URL when the env var is not set.
    # For local dev, set CORS_ORIGINS=http://localhost:5173 in marketplace-api/.env
    _cors_env = os.getenv("CORS_ORIGINS", "https://markethub-two-khaki.vercel.app")
    if _cors_env == "*":
        CORS_ORIGINS = "*"
    else:
        # Split comma-separated string → list, e.g.:
        # "https://markethub-two-khaki.vercel.app,http://localhost:5173"
        CORS_ORIGINS = [o.strip() for o in _cors_env.split(",") if o.strip()]