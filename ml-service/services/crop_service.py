"""
Crop Recommendation inference service.
Loads the Joblib-saved Scikit-learn pipeline and metadata trained in training/train_crop_model.py.
"""

import json
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
PIPELINE_PATH = MODELS_DIR / "crop_recommendation_pipeline.joblib"
METADATA_PATH = MODELS_DIR / "crop_model_metadata.json"
COMPARISON_REPORT_PATH = MODELS_DIR / "model_comparison_report.json"


class ModelUnavailableError(RuntimeError):
    """Raised when the trained ML model artifact cannot be loaded."""


class CropModelService:
    def __init__(self) -> None:
        self.pipeline: Any = None
        self.metadata: dict[str, Any] | None = None
        self.comparison_report: dict[str, Any] | None = None

    def load_artifacts(self) -> None:
        if not PIPELINE_PATH.exists() or not METADATA_PATH.exists():
            self.pipeline = None
            self.metadata = None
            raise ModelUnavailableError(
                "Trained crop model artifacts not found. Run training/train_crop_model.py first."
            )

        self.pipeline = joblib.load(PIPELINE_PATH)
        self.metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))

        if COMPARISON_REPORT_PATH.exists():
            self.comparison_report = json.loads(
                COMPARISON_REPORT_PATH.read_text(encoding="utf-8")
            )

    def ensure_loaded(self) -> None:
        if self.pipeline is None or self.metadata is None:
            self.load_artifacts()

    def is_ready(self) -> bool:
        try:
            self.ensure_loaded()
            return True
        except ModelUnavailableError:
            return False

    def get_model_info(self) -> dict[str, Any]:
        self.ensure_loaded()
        info = dict(self.metadata)
        if self.comparison_report:
            info["modelComparison"] = self.comparison_report.get("modelComparison", [])
            info["datasetSummary"] = {
                "rowsCleaned": self.comparison_report.get("dataset", {}).get("rowsCleaned"),
                "numClasses": self.comparison_report.get("dataset", {}).get("numClasses"),
            }
        return info

    def predict_crop(self, features: dict[str, float]) -> dict[str, Any]:
        self.ensure_loaded()

        feature_order: list[str] = self.metadata["featureOrder"]
        row = {col: float(features[col]) for col in feature_order}
        input_df = pd.DataFrame([row], columns=feature_order)

        probabilities = self.pipeline.predict_proba(input_df)[0]
        class_labels = [str(label) for label in self.pipeline.classes_]

        ranked = sorted(
            zip(class_labels, probabilities),
            key=lambda item: float(item[1]),
            reverse=True,
        )

        top_crop, top_prob = ranked[0]
        alternatives = [
            {
                "crop": crop_name,
                "confidence": round(float(prob), 4),
            }
            for crop_name, prob in ranked[1:4]
            if float(prob) > 0
        ]

        # If the classifier gave 100% probability to a single class, still list top ranked alternatives transparently
        if not alternatives:
            alternatives = [
                {
                    "crop": crop_name,
                    "confidence": round(float(prob), 4),
                }
                for crop_name, prob in ranked[1:4]
            ]

        return {
            "success": True,
            "recommendedCrop": top_crop,
            "confidence": round(float(top_prob), 4),
            "alternatives": alternatives,
            "modelVersion": self.metadata["modelVersion"],
        }


crop_model_service = CropModelService()
