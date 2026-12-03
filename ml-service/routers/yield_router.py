from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from services.yield_service import (
    InvalidYieldInputError,
    YieldModelUnavailableError,
    yield_model_service,
)

router = APIRouter(tags=["Crop Yield Prediction ML"])


class YieldPredictionRequest(BaseModel):
    crop: str = Field(..., min_length=1, max_length=100)
    season: str = Field(..., min_length=1, max_length=50)
    state: str = Field(..., min_length=1, max_length=100)
    areaHectares: float = Field(..., gt=0, le=100000)
    annualRainfall: float = Field(..., ge=0, le=10000)
    fertilizerKgPerHectare: Optional[float] = Field(default=None, ge=0, le=2000)
    pesticideKgPerHectare: Optional[float] = Field(default=None, ge=0, le=200)


class YieldPredictionResponse(BaseModel):
    success: bool
    predictedYieldPerHectare: float
    estimatedTotalProduction: float
    yieldUnit: str
    productionUnit: str
    modelVersion: str
    inputSummary: dict
    limitations: list[str]


@router.get("/yield-model-info")
def get_yield_model_info():
    try:
        info = yield_model_service.get_model_info()
        return {"success": True, **info}
    except YieldModelUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post("/predict-yield", response_model=YieldPredictionResponse)
def predict_yield(payload: YieldPredictionRequest):
    try:
        return yield_model_service.predict_yield(payload.model_dump())
    except InvalidYieldInputError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except YieldModelUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
