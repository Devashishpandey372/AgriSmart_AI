import io
import os
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np
from fastapi.testclient import TestClient
from PIL import Image

ML_SERVICE_DIR = Path(__file__).resolve().parent.parent
if str(ML_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(ML_SERVICE_DIR))

from disease.services.disease_service import (  # noqa: E402
    DiseaseModelUnavailableError,
    disease_model_service,
)
from main import app  # noqa: E402
from services.crop_service import crop_model_service  # noqa: E402


class TestDiseaseMLService(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        crop_model_service.load_artifacts()
        disease_model_service.load_artifacts()
        cls.client = TestClient(app)

        # Pick one real PlantVillage sample from disk for smoke inference
        sample_dir = ML_SERVICE_DIR / "disease" / "datasets" / "plantvillage_subset" / "Tomato___healthy"
        cls.sample_image_path = next(sample_dir.glob("*.JPG"), None) or next(sample_dir.glob("*.*"))

    def test_disease_model_info_endpoint(self) -> None:
        res = self.client.get("/disease-model-info")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["success"])
        self.assertEqual(body["modelVersion"], "disease-mobilenetv2-v1.0.0")
        self.assertEqual(body["numClasses"], 12)
        self.assertIn("Tomato", body["supportedCrops"])

    def test_predict_disease_valid_image(self) -> None:
        raw = self.sample_image_path.read_bytes()
        res = self.client.post(
            "/predict-disease",
            files={"image": ("leaf.jpg", raw, "image/jpeg")},
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["success"])
        self.assertGreater(body["confidence"], 0.0)
        self.assertLessEqual(body["confidence"], 1.0)
        self.assertEqual(body["modelVersion"], "disease-mobilenetv2-v1.0.0")
        self.assertEqual(len(body["alternatives"]), 3)

    def test_predict_disease_low_confidence_returns_uncertain(self) -> None:
        # Create a solid gray non-leaf image and raise threshold briefly if needed to guarantee uncertain branch
        img = Image.fromarray(np.full((224, 224, 3), 128, dtype=np.uint8))
        buf = io.BytesIO()
        img.save(buf, format="JPEG")

        with patch.dict(os.environ, {"DISEASE_CONFIDENCE_THRESHOLD": "0.9999"}):
            res = self.client.post(
                "/predict-disease",
                files={"image": ("unclear.jpg", buf.getvalue(), "image/jpeg")},
            )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["isUncertain"])
        self.assertEqual(body["predictedCrop"], "Uncertain")
        self.assertEqual(body["predictedDisease"], "Inconclusive Prediction")

    def test_predict_disease_invalid_mime_rejected(self) -> None:
        res = self.client.post(
            "/predict-disease",
            files={"image": ("notes.txt", b"not an image", "text/plain")},
        )
        self.assertEqual(res.status_code, 400)

    def test_predict_disease_corrupted_image_rejected(self) -> None:
        res = self.client.post(
            "/predict-disease",
            files={"image": ("bad.jpg", b"corrupted-bytes-123", "image/jpeg")},
        )
        self.assertEqual(res.status_code, 400)

    def test_predict_disease_oversized_image_rejected(self) -> None:
        oversized = b"\x00" * (5 * 1024 * 1024 + 10)
        res = self.client.post(
            "/predict-disease",
            files={"image": ("huge.jpg", oversized, "image/jpeg")},
        )
        self.assertEqual(res.status_code, 400)

    def test_predict_disease_model_unavailable_returns_503(self) -> None:
        raw = self.sample_image_path.read_bytes()
        with patch.object(
            disease_model_service,
            "predict_disease",
            side_effect=DiseaseModelUnavailableError("Model missing"),
        ):
            res = self.client.post(
                "/predict-disease",
                files={"image": ("leaf.jpg", raw, "image/jpeg")},
            )
        self.assertEqual(res.status_code, 503)


if __name__ == "__main__":
    unittest.main()
