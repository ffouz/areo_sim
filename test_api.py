import os
import json
import requests
from dotenv import load_dotenv

load_dotenv()

API_KEY = os.getenv("FR24_SANDBOX_KEY")

url = (
    "https://fr24api.flightradar24.com"
    "/api/live/flight-positions/full"
)

headers = {
    "Authorization": f"Bearer {API_KEY}",
    "Accept": "application/json",
    "Accept-Version": "v1"
}

params = {
    "bounds": "50.682,46.218,14.422,22.243",
    "limit": 10
}

response = requests.get(
    url,
    headers=headers,
    params=params,
    timeout=30
)

print("Status code:", response.status_code)

if response.ok:
    print(json.dumps(response.json(), indent=4))
else:
    print(response.text)