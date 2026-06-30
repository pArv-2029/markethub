import os
from datetime import timedelta
from dotenv import load_dotenv

load_dotenv()

class Config:
    # Database
    SQLALCHEMY_DATABASE_URI    = os.getenv('DATABASE_URL')
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # JWT
    JWT_SECRET_KEY             = os.getenv('JWT_SECRET_KEY')
    JWT_ACCESS_TOKEN_EXPIRES   = timedelta(minutes=50)
    JWT_REFRESH_TOKEN_EXPIRES  = timedelta(days=7)

    # File upload
    MAX_CONTENT_LENGTH         = 5 * 1024 * 1024  # 5MB
    ALLOWED_EXTENSIONS         = {'png', 'jpg', 'jpeg', 'webp'}

    # CORS
    CORS_ORIGINS               = ["http://localhost:5173", "http://localhost:5174"]