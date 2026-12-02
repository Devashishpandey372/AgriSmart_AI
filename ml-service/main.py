from contextlib import asynccontextmanager

from fastapi import FastAPI

from routers.crop_router import router as crop_router
from services.crop_service import ModelUnavailableError, crop_model_service


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        crop_model_service.load_artifacts()
        print(
            f"Loaded crop model: {crop_model_service.metadata.get('modelVersion')}"
        )
    except ModelUnavailableError as exc:
        print(f"Warning: {exc}")
    yield


app = FastAPI(
    title="AgriSmart AI — Machine Learning Microservice",
    description="FastAPI microservice serving validated Scikit-learn models for AgriSmart AI.",
    version="1.0.0",
    lifespan=lifespan,
)

app.include_router(crop_router)
