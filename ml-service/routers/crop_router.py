from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from services.crop_service import ModelUnavailableError, crop_model_service

router = APIRouter(tags=["Crop Recommendation ML"])


class CropPredictionRequest(BaseModel):
    N: float = Field(..., ge=0, le=500, description="Soil Nitrogen ratio/content (kg/ha)")
    P: float = Field(..., ge=0, le=500, description="Soil Phosphorus content (kg/ha)")
    K: float = Field(..., ge=0, le=500, description="Soil Potassium content (kg/ha)")
    temperature: float = Field(..., ge=-10, le=60, description="Ambient temperature (°C)")
    humidity: float = Field(..., ge=0, le=100, description="Relative humidity (%)")
    ph: float = Field(..., ge=0, le=14, description="Soil pH (0 to 14)")
    rainfall: float = Field(..., ge=0, le=5000, description="Rainfall (mm)")


class AlternativeCrop(BaseModel):
    crop: str
    confidence: float


class CropPredictionResponse(BaseModel):
    success: bool
    recommendedCrop: str
    confidence: float
    alternatives: list[AlternativeCrop]
    modelVersion: str


@router.get("/health")
def health_check():
    ready = crop_model_service.is_ready()
    return {
        "success": True,
        "service": "agrismart-ml-service",
        "modelLoaded": ready,
        "modelVersion": (
            crop_model_service.metadata.get("modelVersion")
            if ready and crop_model_service.metadata
            else None
        ),
    }


@router.get("/model-info")
def get_model_info():
    try:
        info = crop_model_service.get_model_info()
        return {
            "success": True,
            **info,
        }
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/predict-crop", response_model=CropPredictionResponse)
def predict_crop(payload: CropPredictionRequest):
    try:
        return crop_model_service.predict_crop(payload.model_dump())
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
