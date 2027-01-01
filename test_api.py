"""Manual sandbox smoke test. Never uses the production key."""
import json
import os
from pathlib import Path

import requests
from dotenv import load_dotenv


def main():
    load_dotenv(Path(__file__).parent / ".env")
    key = os.getenv("FR24_SANDBOX_KEY")
    if not key:
        raise SystemExit("Set FR24_SANDBOX_KEY in .env first.")
    response = requests.get(
        "https://fr24api.flightradar24.com/api/live/flight-positions/full",
        headers={"Authorization": f"Bearer {key}", "Accept": "application/json", "Accept-Version": "v1"},
        params={"bounds": "50.682,46.218,14.422,22.243", "limit": 10},
        timeout=30,
    )
    print("Status code:", response.status_code)
    response.raise_for_status()
    print(json.dumps(response.json(), indent=2))


if __name__ == "__main__":
    main()
