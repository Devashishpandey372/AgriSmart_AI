from contextlib import asynccontextmanager

from fastapi import FastAPI

from disease.routers.disease_router import router as disease_router
from disease.services.disease_service import (
    DiseaseModelUnavailableError,
    disease_model_service,
)
from routers.crop_router import router as crop_router
from routers.yield_router import router as yield_router
from services.crop_service import ModelUnavailableError, crop_model_service
from services.yield_service import (
    YieldModelUnavailableError,
    yield_model_service,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        crop_model_service.load_artifacts()
        print(f"Loaded crop model: {crop_model_service.metadata.get('modelVersion')}")
    except ModelUnavailableError as exc:
        print(f"Warning: {exc}")

    try:
        disease_model_service.load_artifacts()
        print(f"Loaded disease model: {disease_model_service.metadata.get('modelVersion')}")
    except DiseaseModelUnavailableError as exc:
        print(f"Warning: {exc}")

    try:
        yield_model_service.load_artifacts()
        print(f"Loaded yield model: {yield_model_service.metadata.get('modelVersion')}")
    except YieldModelUnavailableError as exc:
        print(f"Warning: {exc}")

    yield


app = FastAPI(
    title="AgriSmart AI — Machine Learning Microservice",
    description="FastAPI microservice serving validated Scikit-learn and TensorFlow/Keras models for AgriSmart AI.",
    version="3.0.0",
    lifespan=lifespan,
)

app.include_router(crop_router)
app.include_router(disease_router)
app.include_router(yield_router)
