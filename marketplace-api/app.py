from flask import Flask
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from flask_cors import CORS
from config import Config
from models.user import db

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # initialize extensions
    db.init_app(app)
    JWTManager(app)
    Migrate(app, db)
    CORS(app, origins=Config.CORS_ORIGINS)

    # import all models so Flask-Migrate sees them
    from models.user import User
    from models.vendor import VendorProfile
    from models.category import Category
    from models.product import Product, ProductImage
    from models.order import Order, OrderItem
    from models.review import Review
    from models.address import Address
    from models.token import RefreshToken

    # ── REGISTER BLUEPRINTS ───────────────────────────────────────────────────
    # Only register blueprints that have actual routes implemented.
    # Uncomment each line as the corresponding route file is built out.

    from routes.auth import auth
    app.register_blueprint(auth)            # POST /auth/register, /login, /refresh, /logout

    from routes.products import products
    app.register_blueprint(products)        # GET|POST /products, GET|PUT|DELETE /products/<id>, reviews

    from routes.orders import orders
    app.register_blueprint(orders)          # POST|GET /orders, GET /orders/<id>, GET /vendor/orders, PUT /orders/<id>/status

    from routes.vendors import vendors
    app.register_blueprint(vendors)         # POST /vendors/apply, GET /vendors/status, /vendor/products|stats

    from routes.admin import admin
    app.register_blueprint(admin)

    return app

app = create_app()

if __name__ == '__main__':
    app.run(debug=True)