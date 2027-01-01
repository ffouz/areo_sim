const airlineSelect = document.getElementById("airline");
const aircraftLayer = document.getElementById("aircraft-layer");
const flightTable = document.getElementById("flight-table");
const refreshButton = document.getElementById("refresh");
const status = document.getElementById("status");

const SVG_NS = "http://www.w3.org/2000/svg";


// Convert geographic coordinates into SVG coordinates
function project(lat, lon) {

    return {
        x: (lon + 180) / 360 * 1000,
        y: (90 - lat) / 180 * 500
    };

}


// Retrieve aircraft data from Flask
async function loadFlights() {

    refreshButton.disabled = true;
    airlineSelect.disabled = true;
    status.textContent = "Loading aircraft...";

    try {

        const airline = airlineSelect.value;
        const response = await fetch(`/api/flights/${airline}`);

        if (!response.ok) {
            throw new Error("Unable to retrieve flight data");
        }

        const result = await response.json();

        renderAircraft(result.data);
        renderTable(result.data);

        document.getElementById("flight-count").textContent =
            `${result.count} tracked aircraft`;

        const sourceLabels = {
            mock: "Local simulated data",
            sandbox: "Flightradar24 sandbox data",
            live: "Flightradar24 live data"
        };

        status.textContent =
            sourceLabels[result.source] ?? "Unknown data source";

    } catch (error) {

        status.textContent = error.message;

    } finally {

        refreshButton.disabled = false;
        airlineSelect.disabled = false;

    }
}


// Render aircraft markers
function renderAircraft(flights) {

    aircraftLayer.replaceChildren();

    flights.forEach(flight => {

        const { x, y } = project(flight.lat, flight.lon);

        const marker = document.createElementNS(SVG_NS, "g");

        marker.setAttribute(
            "transform",
            `translate(${x}, ${y}) rotate(${flight.track})`
        );

        const aircraft = document.createElementNS(SVG_NS, "path");

        aircraft.setAttribute(
            "d",
            "M0 -10 L2 -2 L10 3 L10 5 L2 3 L2 8 " +
            "L5 11 L-5 11 L-2 8 L-2 3 L-10 5 " +
            "L-10 3 L-2 -2 Z"
        );

        aircraft.setAttribute("fill", "#facc15");

        const tooltip = document.createElementNS(SVG_NS, "title");

        tooltip.textContent =
            `${flight.flight} | ${flight.type} | ` +
            `${flight.alt} ft | ${flight.gspeed} kt`;

        marker.appendChild(tooltip);
        marker.appendChild(aircraft);

        aircraftLayer.appendChild(marker);

    });

}

//function renderAircraft(flights) {
//
//    aircraftLayer.replaceChildren();
//
//    flights.forEach(flight => {
//
//        const { x, y } = project(flight.lat, flight.lon);
//
//        const marker = document.createElementNS(SVG_NS, "g");
//
//        marker.setAttribute(
//            "transform",
//            `translate(${x}, ${y})`
//        );
//
//        marker.setAttribute("class", "aircraft-marker");
//
//        const aircraft = document.createElementNS(
//            SVG_NS, "path"
//        );
//
//        aircraft.setAttribute(
//            "d",
//            "M0 -10 L2 -2 L10 3 L10 5 L2 3 L2 8 " +
//            "L5 11 L-5 11 L-2 8 L-2 3 L-10 5 " +
//            "L-10 3 L-2 -2 Z"
//        );
//
//        aircraft.setAttribute(
//            "transform",
//            `rotate(${flight.track ?? 0}) scale(0.65)`
//        );
//
//        aircraft.setAttribute("class", "aircraft-icon");
//
//        // Flight number label
//        const label = document.createElementNS(
//            SVG_NS, "text"
//        );
//
//        label.setAttribute("x", "10");
//        label.setAttribute("y", "-8");
//        label.setAttribute("class", "aircraft-label");
//
//        label.textContent =
//            flight.flight || flight.callsign || flight.reg || "";
//
//        // Aircraft tooltip
//        const tooltip = document.createElementNS(
//            SVG_NS, "title"
//        );
//
//        tooltip.textContent =
//            `${flight.flight} | ${flight.type}\n` +
//            `${flight.reg}\n` +
//            `${flight.orig_iata} → ${flight.dest_iata}\n` +
//            `${flight.alt} ft | ${flight.gspeed} kt`;
//
//        marker.appendChild(tooltip);
//        marker.appendChild(aircraft);
//        marker.appendChild(label);
//
//        // Aircraft selection
//        marker.addEventListener("click", () => {
//
//            document.querySelectorAll(".aircraft-marker")
//                .forEach(item => {
//                    item.classList.remove("selected");
//                });
//
//            marker.classList.add("selected");
//
//        });
//
//        aircraftLayer.appendChild(marker);
//
//    });
//
//}
// Populate aircraft table
function renderTable(flights) {

    flightTable.replaceChildren();

    flights.forEach(flight => {

        const row = flightTable.insertRow();

        const values = [
            flight.flight,
            flight.reg,
            flight.type,
            flight.orig_iata,
            flight.dest_iata,
            flight.alt,
            flight.gspeed
        ];

        values.forEach(value => {
            const cell = row.insertCell();
            cell.textContent = value ?? "N/A";
        });

    });

}


// Event listeners
airlineSelect.addEventListener("change", loadFlights);
refreshButton.addEventListener("click", loadFlights);

loadFlights();