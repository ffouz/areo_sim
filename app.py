from flask import Flask, render_template, jsonify
from flight_service import get_flights, FR24_MODE
from requests.exceptions import RequestException

app = Flask(__name__)

AIRLINES = {
    "ACA": "Air Canada",
    "DAL": "Delta Air Lines",
    "UAL": "United Airlines"
}


@app.route("/")
def index():

    return render_template(
        "index.html",
        airlines=AIRLINES
    )


@app.route("/api/flights/<airline>")
def flights(airline):

    airline = airline.upper()

    if airline not in AIRLINES:
        return jsonify({"error": "Unknown airline"}), 400

    try:

        data = get_flights(airline)

        return jsonify({
            "airline": airline,
            "count": len(data),
            "source": FR24_MODE,
            "data": data
        })

    except RequestException as error:

        app.logger.error("API request failed: %s", error)

        return jsonify({
            "error": "Flightradar24 API request failed"
        }), 502

    except ValueError as error:

        return jsonify({
            "error": str(error)
        }), 500


if __name__ == "__main__":
    app.run(debug=True)