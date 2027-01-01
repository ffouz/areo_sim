from flask import Flask, jsonify, render_template
from requests.exceptions import RequestException

from flight_service import FR24_MODE, get_flights

app = Flask(__name__)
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
