"""
Crop Yield Prediction inference service.
Loads the Joblib regression pipeline and metadata stored under ml-service/yield/models/.
"""

import json
from pathlib import Path
from typing import Any

import joblib
import pandas as pd

BASE_DIR = Path(__file__).resolve().parent.parent / "yield"
MODELS_DIR = BASE_DIR / "models"
PIPELINE_PATH = MODELS_DIR / "yield_prediction_pipeline.joblib"
METADATA_PATH = MODELS_DIR / "yield_model_metadata.json"


class YieldModelUnavailableError(RuntimeError):
    """Raised when the trained yield regression artifact cannot be loaded."""


class InvalidYieldInputError(ValueError):
    """Raised when crop/season/state inputs are outside supported dataset categories."""


class YieldModelService:
    def __init__(self) -> None:
        self.pipeline: Any = None
        self.metadata: dict[str, Any] | None = None
        self._crop_lookup: dict[str, str] = {}
        self._season_lookup: dict[str, str] = {}
        self._state_lookup: dict[str, str] = {}

    def load_artifacts(self) -> None:
        if not PIPELINE_PATH.exists() or not METADATA_PATH.exists():
            self.pipeline = None
            self.metadata = None
            raise YieldModelUnavailableError(
                "Trained yield regression model artifacts not found. Run yield/training/train_yield_model.py first."
            )

        self.pipeline = joblib.load(PIPELINE_PATH)
        self.metadata = json.loads(METADATA_PATH.read_text(encoding="utf-8"))

        self._crop_lookup = {
            c.lower(): c for c in self.metadata.get("supportedCrops", [])
        }
        self._season_lookup = {
            s.lower(): s for s in self.metadata.get("supportedSeasons", [])
        }
        self._state_lookup = {
            st.lower(): st for st in self.metadata.get("supportedStates", [])
        }

    def ensure_loaded(self) -> None:
        if self.pipeline is None or self.metadata is None:
            self.load_artifacts()

    def is_ready(self) -> bool:
        try:
            self.ensure_loaded()
            return True
        except YieldModelUnavailableError:
            return False

    def get_model_info(self) -> dict[str, Any]:
        self.ensure_loaded()
        return {
            "modelName": self.metadata.get("modelName"),
            "modelVersion": self.metadata.get("modelVersion"),
            "yieldUnit": self.metadata.get("yieldUnit"),
            "featureOrder": self.metadata.get("featureOrder"),
            "supportedCrops": self.metadata.get("supportedCrops", []),
            "supportedSeasons": self.metadata.get("supportedSeasons", []),
            "supportedStates": self.metadata.get("supportedStates", []),
            "trainingMedians": self.metadata.get("trainingMedians", {}),
            "datasetAudit": self.metadata.get("datasetAudit", {}),
            "splitStrategy": self.metadata.get("splitStrategy", {}),
            "validationMetrics": self.metadata.get("validationMetrics", {}),
            "testMetrics": self.metadata.get("testMetrics", {}),
            "modelComparison": self.metadata.get("modelComparison", []),
            "trainedAt": self.metadata.get("trainedAt"),
        }

    def predict_yield(self, payload: dict[str, Any]) -> dict[str, Any]:
        self.ensure_loaded()

        raw_crop = str(payload["crop"]).strip()
        raw_season = str(payload["season"]).strip()
        raw_state = str(payload["state"]).strip()

        canonical_crop = self._crop_lookup.get(raw_crop.lower())
        if not canonical_crop:
            raise InvalidYieldInputError(
                f"Unsupported crop '{raw_crop}'. Choose one of the {len(self._crop_lookup)} supported crops in the yield dataset."
            )

        canonical_season = self._season_lookup.get(raw_season.lower())
        if not canonical_season:
            raise InvalidYieldInputError(
                f"Unsupported season '{raw_season}'. Supported seasons: {', '.join(self.metadata.get('supportedSeasons', []))}."
            )

        canonical_state = self._state_lookup.get(raw_state.lower())
        if not canonical_state:
            raise InvalidYieldInputError(
                f"Unsupported state '{raw_state}' in the historical Indian yield dataset."
            )

        area_ha = float(payload["areaHectares"])
        rainfall_mm = float(payload["annualRainfall"])
        medians = self.metadata.get("trainingMedians", {})

        used_defaults = []
        if payload.get("fertilizerKgPerHectare") is not None:
            fert_per_ha = float(payload["fertilizerKgPerHectare"])
        else:
            fert_per_ha = float(medians.get("Fertilizer_Per_Hectare", 140.0))
            used_defaults.append("fertilizerKgPerHectare (training median)")

        if payload.get("pesticideKgPerHectare") is not None:
            pest_per_ha = float(payload["pesticideKgPerHectare"])
        else:
            pest_per_ha = float(medians.get("Pesticide_Per_Hectare", 0.3))
            used_defaults.append("pesticideKgPerHectare (training median)")

        feature_order: list[str] = self.metadata["featureOrder"]
        row = {
            "Crop": canonical_crop,
            "Season": canonical_season,
            "State": canonical_state,
            "Annual_Rainfall": rainfall_mm,
            "Fertilizer_Per_Hectare": fert_per_ha,
            "Pesticide_Per_Hectare": pest_per_ha,
        }
        input_df = pd.DataFrame([row], columns=feature_order)

        raw_pred = float(self.pipeline.predict(input_df)[0])
        yield_per_ha = round(max(0.0, raw_pred), 3)
        total_production = round(yield_per_ha * area_ha, 3)

        limitations = [
            "Model was trained on state-level historical Indian agricultural aggregates (1997–2015 train, 2018–2020 test), not individual field-level trials.",
            "Does not account for soil NPK/pH, seed variety, irrigation timing, or pest outbreaks; actual farm yield can differ substantially.",
            "Coconut is excluded from this model due to unit mismatch (nuts/hectare vs. tonnes/hectare).",
        ]
        if used_defaults:
            limitations.append(
                f"Training-set median baseline used for omitted optional input(s): {', '.join(used_defaults)}."
            )

        return {
            "success": True,
            "predictedYieldPerHectare": yield_per_ha,
            "estimatedTotalProduction": total_production,
            "yieldUnit": "tonnes/hectare",
            "productionUnit": "tonnes",
            "modelVersion": self.metadata["modelVersion"],
            "inputSummary": {
                "crop": canonical_crop,
                "season": canonical_season,
                "state": canonical_state,
                "areaHectares": round(area_ha, 4),
                "annualRainfall": round(rainfall_mm, 2),
                "fertilizerKgPerHectare": round(fert_per_ha, 2),
                "pesticideKgPerHectare": round(pest_per_ha, 4),
                "usedTrainingMediansFor": used_defaults,
            },
            "limitations": limitations,
        }


yield_model_service = YieldModelService()
