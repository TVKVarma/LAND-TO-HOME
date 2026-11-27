"""Python backend for the Bhoomi Blueprint concept-planning website."""

from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory


BASE_DIR = Path(__file__).resolve().parent
app = Flask(__name__)
SQFT_PER_SQM = 10.7639


@app.get("/")
def home():
    return send_from_directory(BASE_DIR, "index.html")


@app.get("/<path:filename>")
def static_files(filename: str):
    allowed = {"styles.css", "app.js", "three-room.js", "robots.txt", "sitemap.xml", "sitemap.html"}
    if filename not in allowed:
        return "Not found", 404
    return send_from_directory(BASE_DIR, filename)


@app.post("/api/estimate")
def calculate_estimate():
    data = request.get_json(silent=True) or {}
    try:
        plot_width = float(data["plot_width"])
        plot_depth = float(data["plot_depth"])
        house_width = float(data["house_width"])
        house_depth = float(data["house_depth"])
        floors = int(data["floors"])
        construction_rate = max(0.0, float(data.get("construction_rate", 0)))
    except (KeyError, TypeError, ValueError):
        return jsonify(error="Enter valid numeric dimensions and rates."), 400

    dims = (plot_width, plot_depth, house_width, house_depth, floors)
    if any(value <= 0 for value in dims):
        return jsonify(error="Dimensions and floor count must be greater than zero."), 400
    if house_width > plot_width or house_depth > plot_depth:
        return jsonify(error="The house footprint must fit within the plot."), 400
    if floors > 5:
        return jsonify(error="For this concept demo, use five floors or fewer."), 400

    land_area_sqm = plot_width * plot_depth
    floor_area_sqm = house_width * house_depth
    built_area_sqft = floor_area_sqm * floors * SQFT_PER_SQM
    total_cost = built_area_sqft * construction_rate

    definitions = [
        ("Cement", "cement_factor", "cement_rate", "bags"),
        ("Steel", "steel_factor", "steel_rate", "kg"),
        ("Bricks", "brick_factor", "brick_rate", "pieces"),
        ("Sand", "sand_factor", "sand_rate", "cu ft"),
        ("Aggregate", "aggregate_factor", "aggregate_rate", "cu ft"),
    ]
    materials = []
    for name, factor_key, rate_key, unit in definitions:
        try:
            factor = max(0.0, float(data.get(factor_key, 0)))
            rate = max(0.0, float(data.get(rate_key, 0)))
        except (TypeError, ValueError):
            return jsonify(error=f"Enter valid values for {name.lower()} quantity and rate."), 400
        quantity = built_area_sqft * factor
        materials.append({
            "name": name,
            "quantity": quantity,
            "unit": unit,
            "cost": quantity * rate,
        })

    return jsonify({
        "land_area_sqm": land_area_sqm,
        "land_area_sqft": land_area_sqm * SQFT_PER_SQM,
        "floor_area_sqm": floor_area_sqm,
        "built_area_sqft": built_area_sqft,
        "floors": floors,
        "construction_rate": construction_rate,
        "estimated_cost": total_cost,
        "cost_low": total_cost * 0.85,
        "cost_high": total_cost * 1.15,
        "materials": materials,
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=7860, debug=False)
