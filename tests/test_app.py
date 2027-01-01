import os
import unittest
from unittest.mock import patch

os.environ["FR24_MODE"] = "mock"
from app import app
import flight_service


class FleetTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_home(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"FleetRadar", response.data)

    def test_airline_counts(self):
        for airline, count in [("ACA", 3), ("DAL", 2), ("UAL", 1)]:
            with self.subTest(airline=airline):
                response = self.client.get(f"/api/flights/{airline}")
                self.assertEqual(response.status_code, 200)
                payload = response.get_json()
                self.assertEqual(payload["count"], count)
                self.assertEqual(payload["source"], "mock")
                self.assertTrue(all(f["painted_as"] == airline for f in payload["data"]))

    def test_invalid_airline(self):
        self.assertEqual(self.client.get("/api/flights/XXX").status_code, 400)

    def test_sandbox_request(self):
        with patch.object(flight_service, "FR24_MODE", "sandbox"), patch.dict(os.environ, {"FR24_SANDBOX_KEY":"test"}), patch.object(flight_service.requests, "get") as get:
            get.return_value.json.return_value = {"data":[{"flight":"SK7679"}]}
            self.assertEqual(flight_service.get_flights("ACA"), [{"flight":"SK7679"}])
            self.assertEqual(get.call_args.kwargs["params"], {"painted_as":"ACA", "limit":10})


if __name__ == "__main__":
    unittest.main()
