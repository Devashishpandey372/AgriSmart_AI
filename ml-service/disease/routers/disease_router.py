from fastapi import APIRouter, File, HTTPException, UploadFile
from pydantic import BaseModel

from disease.services.disease_service import (
    DiseaseModelUnavailableError,
    InvalidImageError,
    disease_model_service,
)

router = APIRouter(tags=["Crop Disease Detection ML"])

ALLOWED_MIME_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
MAX_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB


class DiseaseAlternative(BaseModel):
    crop: str
    disease: str
    rawLabel: str
    confidence: float


class DiseasePredictionResponse(BaseModel):
    success: bool
    predictedCrop: str
    predictedDisease: str
    rawLabel: str
    confidence: float
    alternatives: list[DiseaseAlternative]
    isUncertain: bool
    confidenceThreshold: float
    modelVersion: str
    advisory: str


@router.get("/disease-model-info")
def get_disease_model_info():
    try:
        info = disease_model_service.get_model_info()
        return {"success": True, **info}
    except DiseaseModelUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/predict-disease", response_model=DiseasePredictionResponse)
async def predict_disease(image: UploadFile = File(...)):
    content_type = (image.content_type or "").lower()
    if content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a JPEG, PNG, or WEBP leaf image.",
        )

    image_bytes = await image.read()
    await image.close()

    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(
            status_code=400,
            detail="Image file exceeds the 5 MB limit.",
        )

    try:
        return disease_model_service.predict_disease(image_bytes)
    except InvalidImageError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except DiseaseModelUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
