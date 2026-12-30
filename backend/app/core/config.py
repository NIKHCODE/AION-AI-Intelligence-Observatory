
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):

    APP_NAME: str = "AION"
    APP_ENV: str = "development"
    DEBUG: bool = True

    SEARCH_PROVIDER: str = "mock"

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.8-flash"

    # Comma-separated Gemini models to try if the primary
    # model reaches its quota or rate limit.
    GEMINI_FALLBACK_MODELS: str = (
        "gemini-3.7-flash,gemini-3.5-flash-lite"
    )

    TAVILY_API_KEY: str = ""

    DATABASE_URL: str = "sqlite:///./aion.db"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
