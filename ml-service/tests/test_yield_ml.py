import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

ML_SERVICE_DIR = Path(__file__).resolve().parent.parent
if str(ML_SERVICE_DIR) not in sys.path:
    sys.path.insert(0, str(ML_SERVICE_DIR))

from main import app  # noqa: E402
from services.yield_service import (  # noqa: E402
    YieldModelUnavailableError,
    yield_model_service,
)


class TestYieldMLService(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        yield_model_service.load_artifacts()
        cls.client = TestClient(app)

    def test_yield_model_info_endpoint(self) -> None:
        res = self.client.get("/yield-model-info")
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["success"])
        self.assertEqual(body["yieldUnit"], "tonnes/hectare")
        self.assertEqual(len(body["modelComparison"]), 4)
        self.assertIn("Wheat", body["supportedCrops"])

    def test_predict_yield_valid_input(self) -> None:
        payload = {
            "crop": "Wheat",
            "season": "Rabi",
            "state": "Punjab",
            "areaHectares": 2.5,
            "annualRainfall": 650,
        }
        res = self.client.post("/predict-yield", json=payload)
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertTrue(body["success"])
        self.assertGreater(body["predictedYieldPerHectare"], 0)
        self.assertAlmostEqual(
            body["estimatedTotalProduction"],
            round(body["predictedYieldPerHectare"] * 2.5, 3),
            places=2,
        )
        self.assertEqual(body["yieldUnit"], "tonnes/hectare")
        self.assertEqual(body["productionUnit"], "tonnes")

    def test_predict_yield_unsupported_crop_rejected(self) -> None:
        payload = {
            "crop": "Coconut",
            "season": "Whole Year",
            "state": "Kerala",
            "areaHectares": 2.0,
            "annualRainfall": 2500,
        }
        res = self.client.post("/predict-yield", json=payload)
        self.assertEqual(res.status_code, 400)

    def test_predict_yield_invalid_area_rejected(self) -> None:
        payload = {
            "crop": "Rice",
            "season": "Kharif",
            "state": "Assam",
            "areaHectares": -1,
            "annualRainfall": 1200,
        }
        res = self.client.post("/predict-yield", json=payload)
        self.assertEqual(res.status_code, 422)

    def test_predict_yield_model_unavailable_returns_503(self) -> None:
        payload = {
            "crop": "Wheat",
            "season": "Rabi",
            "state": "Punjab",
            "areaHectares": 2.0,
            "annualRainfall": 650,
        }
        with patch.object(
            yield_model_service,
            "predict_yield",
            side_effect=YieldModelUnavailableError("Missing"),
        ):
            res = self.client.post("/predict-yield", json=payload)
        self.assertEqual(res.status_code, 503)


if __name__ == "__main__":
    unittest.main()
