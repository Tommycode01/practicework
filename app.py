
from pathlib import Path
import sqlite3

from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Store the database beside app.py.
DATABASE = Path(__file__).with_name("sales.db")

# The server's authoritative sample product catalogue.
# These prices are fictional demo prices in naira.
PRODUCTS = {
    1: {"name": "Bottle Water", "price": 300},
    2: {"name": "Soft Drink", "price": 500},
    3: {"name": "Malt Drink", "price": 700},
    4: {"name": "Instant Noodles", "price": 600},
    5: {"name": "Bread", "price": 1200},
    6: {"name": "Milk Sachet", "price": 250},
    7: {"name": "Bathing Soap", "price": 800},
    8: {"name": "Toothpaste", "price": 1500},
    9: {"name": "Tissue Roll", "price": 500},
    10: {"name": "Hair Bonnet", "price": 1200},
    11: {"name": "Hair Comb", "price": 700},
    12: {"name": "Hair Clips", "price": 500},
}


def get_db():
    connection = sqlite3.connect(DATABASE)
    connection.row_factory = sqlite3.Row
    return connection


def init_db():
    with get_db() as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS sales (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sale_type TEXT NOT NULL
                    CHECK (sale_type IN ('items', 'total_only')),
                total INTEGER NOT NULL CHECK (total > 0),
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS sale_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sale_id INTEGER NOT NULL,
                product_id INTEGER NOT NULL,
                product_name TEXT NOT NULL,
                unit_price INTEGER NOT NULL,
                quantity INTEGER NOT NULL CHECK (quantity > 0),
                line_total INTEGER NOT NULL,
                FOREIGN KEY (sale_id) REFERENCES sales(id)
            );
        """)


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/sales", methods=["POST"])
def save_sale():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify(error="Invalid request data."), 400

    sale_type = data.get("sale_type")

    if sale_type == "items":
        items = data.get("items")

        if not isinstance(items, list) or not items:
            return jsonify(error="Add at least one product."), 400

        validated_items = []
        total = 0

        for item in items:
            if not isinstance(item, dict):
                return jsonify(error="Invalid item data."), 400

            product_id = item.get("id")
            quantity = item.get("quantity")

            if type(product_id) is not int or product_id not in PRODUCTS:
                return jsonify(error="Unknown product."), 400

            if type(quantity) is not int or not 1 <= quantity <= 100000:
                return jsonify(error="Invalid quantity."), 400

            product = PRODUCTS[product_id]
            line_total = product["price"] * quantity
            total += line_total

            validated_items.append({
                "id": product_id,
                "name": product["name"],
                "price": product["price"],
                "quantity": quantity,
                "line_total": line_total,
            })

    elif sale_type == "total_only":
        amount = data.get("amount")

        # Accept positive whole-naira amounts for this prototype.
        if type(amount) is not int or amount <= 0:
            return jsonify(
                error="Enter a positive whole-naira amount."
            ), 400

        total = amount
        validated_items = []

    else:
        return jsonify(error="Invalid sale type."), 400

    # Save the sale and its item details together.
    try:
        with get_db() as db:
            cursor = db.execute(
                "INSERT INTO sales (sale_type, total) VALUES (?, ?)",
                (sale_type, total),
            )
            sale_id = cursor.lastrowid

            for item in validated_items:
                db.execute("""
                    INSERT INTO sale_items
                    (sale_id, product_id, product_name,
                     unit_price, quantity, line_total)
                    VALUES (?, ?, ?, ?, ?, ?)
                """, (
                    sale_id,
                    item["id"],
                    item["name"],
                    item["price"],
                    item["quantity"],
                    item["line_total"],
                ))

    except sqlite3.Error:
        app.logger.exception("Could not save sale")
        return jsonify(error="The sale could not be saved."), 500

    return jsonify(
        message="Sale saved successfully.",
        sale_id=sale_id,
        total=total,
    ), 201


if __name__ == "__main__":
    init_db()
    app.run(debug=True)
