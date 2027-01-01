import os
import json
import requests

from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

DATA_FILE = Path(__file__).parent / "data" / "flights.json"

FR24_MODE = os.getenv("FR24_MODE", "mock").lower()

API_URL = (
    "https://fr24api.flightradar24.com"
    "/api/live/flight-positions/full"
)


def get_mock_flights(airline):

    with DATA_FILE.open("r", encoding="utf-8") as file:
        response = json.load(file)

    return [
        flight for flight in response["data"]
        if flight.get("painted_as") == airline.upper()
    ]

 #   return [
  #      flight for flight in response["data"]
   #     if flight.get("operating_as") == airline.upper()
   # ]


def get_api_flights(airline):

    if FR24_MODE == "sandbox":
        api_key = os.getenv("FR24_SANDBOX_KEY")
    elif FR24_MODE == "live":
        api_key = os.getenv("FR24_LIVE_KEY")
    else:
        raise ValueError("Invalid API mode")

    if not api_key:
        raise ValueError("API key is missing")

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Accept": "application/json",
        "Accept-Version": "v1"
    }

    ##params = {
      #  "operating_as": airline.upper()
    #}

    params = {
        "painted_as": airline.upper(),
        "limit": 10
    }

    response = requests.get(
        API_URL,
        headers=headers,
        params=params,
        timeout=30
    )

    response.raise_for_status()

    return response.json()["data"]


def get_flights(airline):

    if FR24_MODE == "mock":
        return get_mock_flights(airline)

    elif FR24_MODE in ("sandbox", "live"):
        return get_api_flights(airline)

    raise ValueError(f"Unknown mode: {FR24_MODE}")