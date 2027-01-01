import os
import secrets
from flask import Flask, jsonify, render_template, request, Response
from requests.exceptions import RequestException

from flight_service import FR24_MODE, get_flights

app = Flask(__name__)
APP_USERNAME = os.getenv("APP_USERNAME")
APP_PASSWORD = os.getenv("APP_PASSWORD")

if not APP_USERNAME or not APP_PASSWORD:
    raise RuntimeError("Application credentials are missing")


@app.before_request
def require_authentication():

    auth = request.authorization

    if auth and auth.type == "basic":

        valid_username = secrets.compare_digest(
            (auth.username or "").encode(),
            APP_USERNAME.encode()
        )

        valid_password = secrets.compare_digest(
            (auth.password or "").encode(),
            APP_PASSWORD.encode()
        )

        if valid_username and valid_password:
            return None

    return Response(
        "Authentication required",
        401,
        {
            "WWW-Authenticate":
                'Basic realm="FleetRadar"'
        }
    )

AIRLINES = {"ACA": "Air Canada", "DAL": "Delta Air Lines", "UAL": "United Airlines"}


@app.route("/")
def index():
    return render_template("index.html", airlines=AIRLINES, mode=FR24_MODE)


@app.route("/api/flights/<airline>")
def flights(airline):
    airline = airline.upper()
    if airline not in AIRLINES:
        return jsonify(error="Unknown airline"), 400
    try:
        data = get_flights(airline)
        response = jsonify(airline=airline, count=len(data), source=FR24_MODE, data=data)
        response.headers["Cache-Control"] = "no-store"
        return response
    except RequestException as error:
        app.logger.warning("FR24 request failed: %s", type(error).__name__)
        return jsonify(error="Flightradar24 API request failed"), 502
    except ValueError as error:
        return jsonify(error=str(error)), 500


if __name__ == "__main__":
    app.run(debug=True)
