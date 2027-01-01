import json
from pathlib import Path
from urllib.request import urlopen

WIDTH = 1000
HEIGHT = 500

URL = (
    "https://raw.githubusercontent.com/"
    "nvkelso/natural-earth-vector/master/"
    "geojson/ne_110m_admin_0_countries.geojson"
)

OUTPUT = Path(__file__).parent / "static" / "world.svg"


def project(lon, lat):
    x = (lon + 180) / 360 * WIDTH
    y = (90 - lat) / 180 * HEIGHT
    return x, y


def ring_to_path(ring):

    points = [project(lon, lat) for lon, lat in ring]

    path = f"M {points[0][0]:.2f},{points[0][1]:.2f}"

    for x, y in points[1:]:
        path += f" L {x:.2f},{y:.2f}"

    return path + " Z"


def generate_map():
    GEOJSON_FILE = (
            Path(__file__).parent / "data" / "world.geojson"
    )

    with GEOJSON_FILE.open("r", encoding="utf-8") as file:
        geojson = json.load(file)

    print("Downloading Natural Earth geographic data...")

    #with urlopen(URL, timeout=30) as response:
     #   geojson = json.load(response)

    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" '
        'viewBox="0 0 1000 500">',

        '<rect width="1000" height="500" fill="#080f19"/>'
    ]

    # Latitude and longitude grid
    svg.append(
        '<g stroke="#1b2b3c" stroke-width="0.4">'
    )

    for lon in range(-180, 181, 30):
        x, _ = project(lon, 0)
        svg.append(f'<path d="M{x} 0 V500"/>')

    for lat in range(-90, 91, 30):
        _, y = project(0, lat)
        svg.append(f'<path d="M0 {y} H1000"/>')

    svg.append("</g>")

    # Country boundaries
    svg.append(
        '<g fill="#172b3a" stroke="#365365" '
        'stroke-width="0.35" fill-rule="evenodd">'
    )

    for feature in geojson["features"]:

        geometry = feature["geometry"]

        if geometry["type"] == "Polygon":
            polygons = [geometry["coordinates"]]

        elif geometry["type"] == "MultiPolygon":
            polygons = geometry["coordinates"]

        else:
            continue

        for polygon in polygons:

            path = " ".join(
                ring_to_path(ring) for ring in polygon
            )

            svg.append(f'<path d="{path}"/>')

    svg.append("</g>")
    svg.append("</svg>")

    OUTPUT.parent.mkdir(exist_ok=True)

    OUTPUT.write_text(
        "\n".join(svg),
        encoding="utf-8"
    )

    print(f"Map generated: {OUTPUT}")


if __name__ == "__main__":
    generate_map()