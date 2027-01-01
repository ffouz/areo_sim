"use strict";

const airlineSelect = document.getElementById("airline");
const aircraftLayer = document.getElementById("aircraft-layer");
const flightTable = document.getElementById("flight-table");
const refreshButton = document.getElementById("refresh");
const status = document.getElementById("status");
const map = document.getElementById("map");
const SVG_NS = "http://www.w3.org/2000/svg";
const aircraftPath = "M0 -10 L2 -2 L10 3 L10 5 L2 3 L2 8 L5 11 L-5 11 L-2 8 L-2 3 L-10 5 L-10 3 L-2 -2 Z";

let currentFlights = [];
let selectedFlightId = null;
let view = { x: 0, y: 0, width: 1000, height: 500 };
let drag = null;

const aircraftNames = {
    B788:"Boeing 787-8", B789:"Boeing 787-9", B78X:"Boeing 787-10",
    B77W:"Boeing 777-300ER", B772:"Boeing 777-200", B738:"Boeing 737-800",
    B739:"Boeing 737-900", B38M:"Boeing 737 MAX 8", BCS1:"Airbus A220-100",
    BCS3:"Airbus A220-300", A320:"Airbus A320", A20N:"Airbus A320neo",
    A321:"Airbus A321", A21N:"Airbus A321neo", A333:"Airbus A330-300",
    A339:"Airbus A330-900", A359:"Airbus A350-900", A35K:"Airbus A350-1000"
};

function project(lat, lon) {
    return { x: (lon + 180) / 360 * 1000, y: (90 - lat) / 180 * 500 };
}

function formatNumber(value, decimals = 0) {
    if (value == null || value === "" || !Number.isFinite(Number(value))) return "N/A";
    return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: decimals, maximumFractionDigits: decimals
    });
}

function withUnit(value, unit) {
    const number = formatNumber(value);
    return number === "N/A" ? number : number + unit;
}

function createElement(tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    el.textContent = value ?? "N/A";
    return el;
}

function selectAircraft(flightId) {
    const flight = currentFlights.find(f => String(f.fr24_id) === flightId);
    if (!flight) return;
    selectedFlightId = flightId;
    document.querySelectorAll(".aircraft-marker").forEach(marker => {
        marker.classList.toggle("selected", marker.dataset.flightId === flightId);
        marker.setAttribute("aria-pressed", String(marker.dataset.flightId === flightId));
    });
    document.querySelectorAll("#flight-table tr").forEach(row => {
        row.classList.toggle("selected-row", row.dataset.flightId === flightId);
    });
    renderAircraftDetails(flight);
}

function renderAircraftDetails(flight) {
    const panel = document.getElementById("aircraft-details");
    panel.replaceChildren();
    panel.append(
        createElement("h2", "selected-flight", flight.flight || flight.callsign || flight.reg),
        createElement("p", "aircraft-name", aircraftNames[flight.type] || flight.type || "Unknown"),
        createElement("p", "muted", flight.reg)
    );
    const route = createElement("div", "flight-route", "");
    route.append(
        createElement("strong", "", flight.orig_iata),
        createElement("span", "route-arrow", "✈"),
        createElement("strong", "", flight.dest_iata)
    );
    panel.append(route);
    const fields = [
        ["Altitude", withUnit(flight.alt, " ft")],
        ["Ground speed", withUnit(flight.gspeed, " kt")],
        ["Track", withUnit(flight.track, "°")],
        ["Vertical speed", withUnit(flight.vspeed, " ft/min")],
        ["Latitude", formatNumber(flight.lat, 4)],
        ["Longitude", formatNumber(flight.lon, 4)],
        ["Aircraft type", flight.type],
        ["Callsign", flight.callsign],
        ["Registration", flight.reg],
        ["Livery", flight.painted_as],
        ["Operator", flight.operating_as],
        ["Signal source", flight.source],
        ["Last observation", flight.timestamp]
    ];
    for (const [label, value] of fields) {
        const row = createElement("div", "detail-row", "");
        row.append(createElement("span", "muted", label), createElement("strong", "", value));
        panel.append(row);
    }
}

function renderAircraft(flights) {
    aircraftLayer.replaceChildren();
    for (const flight of flights) {
        if (!Number.isFinite(flight.lat) || !Number.isFinite(flight.lon)) continue;
        if (Math.abs(flight.lat) > 90 || Math.abs(flight.lon) > 180) continue;
        const { x, y } = project(flight.lat, flight.lon);
        const marker = document.createElementNS(SVG_NS, "g");
        marker.setAttribute("class", "aircraft-marker");
        marker.dataset.x = x;
        marker.dataset.y = y;
        marker.dataset.flightId = String(flight.fr24_id);
        marker.setAttribute("tabindex", "0");
        marker.setAttribute("role", "button");
        marker.setAttribute("aria-label", flight.flight || flight.callsign || flight.reg || "Aircraft");
        const aircraft = document.createElementNS(SVG_NS, "path");
        aircraft.setAttribute("d", aircraftPath);
        aircraft.setAttribute("transform", "rotate(" + (flight.track ?? 0) + ") scale(0.65)");
        aircraft.setAttribute("class", "aircraft-icon");
        const label = document.createElementNS(SVG_NS, "text");
        label.setAttribute("x", "10");
        label.setAttribute("y", "-8");
        label.setAttribute("class", "aircraft-label");
        label.textContent = flight.flight || flight.callsign || flight.reg || "";
        const tooltip = document.createElementNS(SVG_NS, "title");
        tooltip.textContent = [flight.flight, flight.type, flight.reg, withUnit(flight.alt, " ft"), withUnit(flight.gspeed, " kt")].filter(Boolean).join(" | ");
        marker.append(tooltip, aircraft, label);
        const select = () => selectAircraft(String(flight.fr24_id));
        marker.addEventListener("click", select);
        marker.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); }
        });
        aircraftLayer.append(marker);
    }
    updateMarkerScale();
}

function renderTable(flights) {
    flightTable.replaceChildren();
    for (const flight of flights) {
        const row = flightTable.insertRow();
        row.dataset.flightId = String(flight.fr24_id);
        row.tabIndex = 0;
        const select = () => selectAircraft(String(flight.fr24_id));
        row.addEventListener("click", select);
        row.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); }
        });
        const values = [flight.flight || flight.callsign, flight.reg, flight.type,
            flight.orig_iata, flight.dest_iata, formatNumber(flight.alt), formatNumber(flight.gspeed)];
        for (const value of values) row.insertCell().textContent = value ?? "N/A";
    }
}

function renderFleetSummary(flights) {
    const types = new Set(flights.map(f => f.type).filter(Boolean));
    function average(field) {
        const values = flights.map(f => f[field]).filter(Number.isFinite);
        return values.length ? values.reduce((a,b) => a+b, 0) / values.length : null;
    }
    document.getElementById("total-aircraft").textContent = flights.length;
    document.getElementById("total-types").textContent = types.size;
    document.getElementById("avg-altitude").textContent = withUnit(average("alt"), " ft");
    document.getElementById("avg-speed").textContent = withUnit(average("gspeed"), " kt");
}

function updateMarkerScale() {
    const scale = view.width / 1000;
    aircraftLayer.querySelectorAll(".aircraft-marker").forEach(marker => {
        marker.setAttribute("transform", "translate(" + marker.dataset.x + "," + marker.dataset.y + ") scale(" + scale + ")");
    });
}

function updateView() {
    view.x = Math.max(0, Math.min(1000 - view.width, view.x));
    view.y = Math.max(0, Math.min(500 - view.height, view.y));
    map.setAttribute("viewBox", [view.x,view.y,view.width,view.height].join(" "));
    updateMarkerScale();
}

function getMapPoint(event) {
    const point = map.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(map.getScreenCTM().inverse());
}

function zoom(factor, point = { x:view.x + view.width / 2, y:view.y + view.height / 2 }) {
    const width = Math.max(80, Math.min(1000, view.width * factor));
    factor = width / view.width;
    view.x = point.x - (point.x - view.x) * factor;
    view.y = point.y - (point.y - view.y) * factor;
    view.width = width;
    view.height = width / 2;
    updateView();
}

function resetMap() {
    view = { x:0, y:0, width:1000, height:500 };
    updateView();
}

map.addEventListener("wheel", event => {
    event.preventDefault();
    zoom(event.deltaY > 0 ? 1.15 : 1/1.15, getMapPoint(event));
}, { passive:false });

map.addEventListener("pointerdown", event => {
    if (event.button !== 0 || event.target.closest(".aircraft-marker")) return;
    drag = { id:event.pointerId, x:event.clientX, y:event.clientY };
    map.setPointerCapture(event.pointerId);
    map.style.cursor = "grabbing";
});
map.addEventListener("pointermove", event => {
    if (!drag || drag.id !== event.pointerId) return;
    const scale = map.getScreenCTM().a;
    view.x -= (event.clientX - drag.x) / scale;
    view.y -= (event.clientY - drag.y) / scale;
    drag.x = event.clientX;
    drag.y = event.clientY;
    updateView();
});
function stopDragging(event) {
    if (drag && drag.id === event.pointerId) {
        drag = null;
        map.style.cursor = "grab";
    }
}
["pointerup","pointercancel","lostpointercapture"].forEach(name => map.addEventListener(name, stopDragging));
map.addEventListener("dblclick", event => {
    if (!event.target.closest(".aircraft-marker")) resetMap();
});
document.getElementById("zoom-in").addEventListener("click", () => zoom(1/1.3));
document.getElementById("zoom-out").addEventListener("click", () => zoom(1.3));
document.getElementById("reset-map").addEventListener("click", resetMap);

function renderFlights(flights) {
    currentFlights = flights;
    renderAircraft(flights);
    renderTable(flights);
    renderFleetSummary(flights);
    document.getElementById("flight-count").textContent = flights.length + " tracked aircraft";
    const previous = flights.find(f => String(f.fr24_id) === selectedFlightId);
    if (previous) selectAircraft(String(previous.fr24_id));
    else if (flights.length) selectAircraft(String(flights[0].fr24_id));
    else {
        selectedFlightId = null;
        document.getElementById("aircraft-details").textContent = "No aircraft available.";
    }
}

async function loadFlights() {
    airlineSelect.disabled = true;
    refreshButton.disabled = true;
    status.textContent = "Loading aircraft...";
    try {
        const response = await fetch("/api/flights/" + encodeURIComponent(airlineSelect.value));
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Unable to retrieve flight data.");
        if (!Array.isArray(result.data)) throw new Error("Unexpected response.");
        renderFlights(result.data);
        const sourceLabels = {
            mock:"Local simulated data",
            sandbox:"FR24 sandbox: fixed sample, airline filter ignored.",
            live:"Flightradar24 live data: capped query, not the complete fleet."
        };
        status.textContent = sourceLabels[result.source] || "Unknown data source";
    } catch (error) {
        renderFlights([]);
        status.textContent = error.message;
    } finally {
        airlineSelect.disabled = false;
        refreshButton.disabled = false;
    }
}
airlineSelect.addEventListener("change", () => { selectedFlightId = null; loadFlights(); });
refreshButton.addEventListener("click", loadFlights);
loadFlights();
