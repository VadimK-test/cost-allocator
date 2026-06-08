from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str = "postgresql+asyncpg://costalloc:costalloc@localhost:5432/costalloc"

    class Config:
        env_file = ".env"

settings = Settings()