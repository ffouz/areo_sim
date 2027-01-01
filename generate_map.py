import json
import os
from pathlib import Path

import requests
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env")

DATA_FILE = ROOT / "data" / "flights.json"
FR24_MODE = os.getenv("FR24_MODE", "mock").strip().lower()
API_URL = "https://fr24api.flightradar24.com/api/live/flight-positions/full"


def get_mock_flights(airline):
    payload = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    return [f for f in payload["data"] if f.get("painted_as") == airline.upper()]


def get_api_flights(airline):
    key_name = {"sandbox": "FR24_SANDBOX_KEY", "live": "FR24_LIVE_KEY"}.get(FR24_MODE)
    if key_name is None:
        raise ValueError("Unknown API mode")
    key = os.getenv(key_name)
    if not key:
        raise ValueError(f"Missing {key_name}")
    limit = int(os.getenv("FR24_LIVE_LIMIT", "10")) if FR24_MODE == "live" else 10
    if not 1 <= limit <= 1000:
        raise ValueError("FR24_LIVE_LIMIT must be between 1 and 1000")
    response = requests.get(
        API_URL,
        headers={
            "Authorization": f"Bearer {key}",
            "Accept": "application/json",
            "Accept-Version": "v1",
        },
        params={"painted_as": airline.upper(), "limit": limit},
        timeout=30,
    )
    response.raise_for_status()
    data = response.json().get("data")
    if not isinstance(data, list):
        raise ValueError("Unexpected FR24 response")
    # Sandbox returns a fixed fixture regardless of the requested airline.
    return data


def get_flights(airline):
    if FR24_MODE == "mock":
        return get_mock_flights(airline)
    if FR24_MODE in ("sandbox", "live"):
        return get_api_flights(airline)
    raise ValueError(f"Unknown mode: {FR24_MODE}")
