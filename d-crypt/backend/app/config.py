import os
from pydantic import BaseModel


class Settings(BaseModel):
    app_name: str = "D-Crypt API"
    environment: str = os.getenv("ENVIRONMENT", "development")


settings = Settings()
