import sys
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

ML_SERVICE_DIR = Path(__file__).resolve().parent.parent
if str(ML_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(ML_SERVICE_DIR))

from main import app  # noqa: E402
from services.crop_service import crop_model_service  # noqa: E402


class TestCropMLService(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        crop_model_service.load_artifacts()
        cls.client = TestClient(app)

    def test_health_endpoint(self) -> None:
        res = self.client.get("/health")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["success"])
        self.assertTrue(body["modelLoaded"])
        self.assertIsNotNone(body["modelVersion"])

    def test_model_info_endpoint(self) -> None:
        res = self.client.get("/model-info")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["success"])
        self.assertEqual(body["numClasses"], 22)
        self.assertEqual(
            body["featureOrder"],
            ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"],
        )
        self.assertEqual(len(body["modelComparison"]), 5)

    def test_predict_crop_valid_input(self) -> None:
        payload = {
            "N": 90,
            "P": 42,
            "K": 43,
            "temperature": 25,
            "humidity": 80,
            "ph": 6.5,
            "rainfall": 220,
        }
        res = self.client.post("/predict-crop", json=payload)
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["success"])
        self.assertIn(body["recommendedCrop"], crop_model_service.metadata["classes"])
        self.assertGreater(body["confidence"], 0.0)
        self.assertLessEqual(body["confidence"], 1.0)
        self.assertGreaterEqual(len(body["alternatives"]), 1)
        self.assertEqual(body["modelVersion"], crop_model_service.metadata["modelVersion"])

    def test_predict_crop_invalid_ph_rejected(self) -> None:
        payload = {
            "N": 90,
            "P": 42,
            "K": 43,
            "temperature": 25,
            "humidity": 70,
            "ph": 19.5,
            "rainfall": 120,
        }
        res = self.client.post("/predict-crop", json=payload)
        self.assertEqual(res.status_code, 422)


if __name__ == "__main__":
    unittest.main()
