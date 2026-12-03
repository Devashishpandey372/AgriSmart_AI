"""
Plant Leaf Disease Detection inference service (MobileNetV2).
Loads the Keras model and metadata trained in disease/training/train_disease_model.py.
"""

import io
import json
import os
from pathlib import Path
from typing import Any

import numpy as np
import tensorflow as tf
from PIL import Image

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"
MODEL_PATH = MODELS_DIR / "disease_mobilenetv2.keras"
METADATA_PATH = MODELS_DIR / "disease_model_metadata.json"

DEFAULT_CONFIDENCE_THRESHOLD = 0.60


def get_confidence_threshold(metadata: dict[str, Any] | None = None) -> float:
    env_val = os.getenv("DISEASE_CONFIDENCE_THRESHOLD")
    if env_val is not None:
        return float(env_val)
    if metadata and "confidenceThreshold" in metadata:
        return float(metadata["confidenceThreshold"])
    return DEFAULT_CONFIDENCE_THRESHOLD

CLASS_LABELS_DISPLAY = {
    "Corn_(maize)___Common_rust_": ("Corn (Maize)", "Common Rust"),
    "Corn_(maize)___Northern_Leaf_Blight": ("Corn (Maize)", "Northern Leaf Blight"),
    "Corn_(maize)___healthy": ("Corn (Maize)", "Healthy"),
    "Pepper,_bell___Bacterial_spot": ("Bell Pepper", "Bacterial Spot"),
    "Pepper,_bell___healthy": ("Bell Pepper", "Healthy"),
    "Potato___Early_blight": ("Potato", "Early Blight"),
    "Potato___Late_blight": ("Potato", "Late Blight"),
    "Potato___healthy": ("Potato", "Healthy"),
    "Tomato___Bacterial_spot": ("Tomato", "Bacterial Spot"),
    "Tomato___Early_blight": ("Tomato", "Early Blight"),
    "Tomato___Late_blight": ("Tomato", "Late Blight"),
    "Tomato___healthy": ("Tomato", "Healthy"),
}

DISEASE_ADVISORIES = {
    "Healthy": (
        "The leaf appears healthy within the trained model's visual patterns. Continue routine "
        "field scouting, balanced nutrition, and proper irrigation hygiene."
    ),
    "Common Rust": (
        "Fungal rust pustules can spread in cool, humid conditions. Remove heavily affected lower "
        "leaves where practical, improve air circulation, and consult an agricultural officer before "
        "selecting any fungicide."
    ),
    "Northern Leaf Blight": (
        "Long cigar-shaped lesions can reduce photosynthetic area. Rotate crops, clear infected "
        "crop residue after harvest, and seek local agronomy advice for resistant hybrids or treatment."
    ),
    "Bacterial Spot": (
        "Bacterial spot spreads rapidly via rain splash and overhead irrigation. Avoid working in "
        "wet foliage, sanitize tools, and consult a plant protection specialist for copper-based or "
        "bactericide guidance."
    ),
    "Early Blight": (
        "Early blight often shows concentric ring spots on older leaves. Prune severely affected "
        "foliage, water at the soil base rather than overhead, and consult an agronomist before applying "
        "protective sprays."
    ),
    "Late Blight": (
        "Late blight can progress very rapidly under cool, wet conditions. Isolate affected plants "
        "immediately, avoid overhead watering, and contact your nearest Krishi Vigyan Kendra (KVK) "
        "or agricultural expert promptly."
    ),
}


class DiseaseModelUnavailableError(RuntimeError):
    """Raised when the trained disease model or metadata cannot be loaded."""


class InvalidImageError(ValueError):
    """Raised when uploaded file bytes cannot be decoded as a valid image."""


class DiseaseModelService:
    def __init__(self) -> None:
        self.model: Any = None
        self.metadata: dict[str, Any] | None = None

    def load_artifacts(self) -> None:
        if not MODEL_PATH.exists() or not METADATA_PATH.exists():
            self.model = None
            self.metadata = None
            raise DiseaseModelUnavailableError(
                "Trained disease detection model artifacts not found. Run disease/training/train_disease_model.py first."
            )

        self.model = tf.keras.models.load_model(MODEL_PATH, compile=False)
        self.metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))

    def ensure_loaded(self) -> None:
        if self.model is None or self.metadata is None:
            self.load_artifacts()

    def is_ready(self) -> bool:
        try:
            self.ensure_loaded()
            return True
        except DiseaseModelUnavailableError:
            return False

    def get_model_info(self) -> dict[str, Any]:
        self.ensure_loaded()
        return {
            "modelName": self.metadata.get("modelName"),
            "modelVersion": self.metadata.get("modelVersion"),
            "architecture": self.metadata.get("architecture"),
            "inputSize": self.metadata.get("inputSize"),
            "confidenceThreshold": get_confidence_threshold(self.metadata),
            "supportedCrops": self.metadata.get("supportedCrops", []),
            "supportedClasses": self.metadata.get("formattedClasses", []),
            "numClasses": self.metadata.get("numClasses", 0),
            "testMetrics": self.metadata.get("testMetrics", {}),
            "datasetSplit": self.metadata.get("datasetSplit", {}),
            "trainingConfig": self.metadata.get("trainingConfig", {}),
            "trainedAt": self.metadata.get("trainedAt"),
        }

    def preprocess_image(self, image_bytes: bytes) -> np.ndarray:
        if not image_bytes:
            raise InvalidImageError("Uploaded image file is empty.")

        try:
            with Image.open(io.BytesIO(image_bytes)) as img_check:
                img_check.verify()

            with Image.open(io.BytesIO(image_bytes)) as img:
                rgb_img = img.convert("RGB")
                target_w, target_h = self.metadata.get("inputSize", [224, 224])
                resized = rgb_img.resize((int(target_w), int(target_h)), Image.Resampling.BILINEAR)
                arr = np.asarray(resized, dtype=np.float32)
        except Exception as exc:
            raise InvalidImageError(
                "Uploaded file is corrupted or not a supported image format."
            ) from exc

        return np.expand_dims(arr, axis=0)

    def predict_disease(self, image_bytes: bytes) -> dict[str, Any]:
        self.ensure_loaded()
        batch_tensor = self.preprocess_image(image_bytes)

        probabilities = self.model.predict(batch_tensor, verbose=0)[0]
        raw_classes: list[str] = self.metadata["classes"]

        ranked = sorted(
            zip(raw_classes, probabilities),
            key=lambda item: float(item[1]),
            reverse=True,
        )

        top_raw, top_prob_raw = ranked[0]
        top_prob = round(float(top_prob_raw), 4)
        threshold = get_confidence_threshold(self.metadata)

        alternatives = []
        for raw_label, prob in ranked[1:4]:
            crop_name, disease_name = CLASS_LABELS_DISPLAY.get(raw_label, (raw_label, raw_label))
            alternatives.append(
                {
                    "crop": crop_name,
                    "disease": disease_name,
                    "rawLabel": raw_label,
                    "confidence": round(float(prob), 4),
                }
            )

        if top_prob < threshold:
            return {
                "success": True,
                "predictedCrop": "Uncertain",
                "predictedDisease": "Inconclusive Prediction",
                "rawLabel": top_raw,
                "confidence": top_prob,
                "alternatives": alternatives,
                "isUncertain": True,
                "confidenceThreshold": threshold,
                "modelVersion": self.metadata["modelVersion"],
                "advisory": (
                    f"Model confidence ({top_prob * 100:.1f}%) is below the {threshold * 100:.0f}% "
                    "reliability threshold. This image may be unclear, out of focus, heavily shadowed, "
                    "or from a crop outside the supported classes (Corn, Bell Pepper, Potato, Tomato). "
                    "Please upload a clearer close-up photo of a single leaf or consult an agricultural expert."
                ),
            }

        crop_name, disease_name = CLASS_LABELS_DISPLAY.get(top_raw, (top_raw, top_raw))
        advisory_text = DISEASE_ADVISORIES.get(
            disease_name,
            "Consult a qualified agricultural specialist or Krishi Vigyan Kendra (KVK) to confirm diagnosis.",
        )

        return {
            "success": True,
            "predictedCrop": crop_name,
            "predictedDisease": disease_name,
            "rawLabel": top_raw,
            "confidence": top_prob,
            "alternatives": alternatives,
            "isUncertain": False,
            "confidenceThreshold": threshold,
            "modelVersion": self.metadata["modelVersion"],
            "advisory": (
                f"{advisory_text} Note: AI-based leaf screening is preliminary guidance and does not "
                "replace laboratory or expert field diagnosis."
            ),
        }


disease_model_service = DiseaseModelService()
