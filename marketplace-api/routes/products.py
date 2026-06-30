# ─────────────────────────────────────────────────────────────────────────────
# marketplace-api/routes/products.py
#
# Blueprint: products  (url_prefix='/products')
#
# Endpoints:
#   GET    /products                  — paginated list with filters
#   GET    /products/<id>             — single product detail
#   POST   /products                  — create (JWT required, approved vendor only)
#   PUT    /products/<id>             — update (JWT required, must own product)
#   DELETE /products/<id>             — soft-delete (JWT required, must own product)
#   GET    /products/<id>/reviews     — list reviews for a product
#   POST   /products/<id>/reviews     — add review (JWT required, customer role)
#
# Ownership model:
#   A vendor's user_id links to VendorProfile.user_id.
#   Products store vendor_profiles.id in Product.vendor_id.
#   So: current_user_id → lookup VendorProfile → compare .id to product.vendor_id
#
# Slug generation:
#   Auto-generated from the product name + a short uuid suffix to guarantee
#   uniqueness without requiring the client to send one.
# ─────────────────────────────────────────────────────────────────────────────

import uuid
import re
from datetime import datetime

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError

from models.user import db, User
from models.product import Product, ProductImage
from models.review import Review
from models.vendor import VendorProfile
from models.category import Category

products = Blueprint('products', __name__, url_prefix='/products')


# ── INTERNAL HELPERS ──────────────────────────────────────────────────────────

def _slugify(text):
    """Convert a product name to a URL-safe slug."""
    text = text.lower().strip()
    text = re.sub(r'[^\w\s-]', '', text)       # remove non-word chars
    text = re.sub(r'[\s_-]+', '-', text)        # spaces → hyphens
    text = re.sub(r'^-+|-+$', '', text)         # strip leading/trailing hyphens
    return text


def _unique_slug(name):
    """Generate a slug guaranteed to be unique by appending a short uuid suffix."""
    base = _slugify(name)
    suffix = uuid.uuid4().hex[:6]               # e.g. 'a3f9c1'
    return f"{base}-{suffix}"


def _get_vendor_profile(user_id):
    """Return the VendorProfile for this user, or None if they have none."""
    return VendorProfile.query.filter_by(user_id=user_id).first()


def _paginate_args():
    """Parse page/per_page from query string with safe defaults."""
    try:
        page     = max(1, int(request.args.get('page', 1)))
        per_page = min(50, max(1, int(request.args.get('per_page', 12))))
    except (ValueError, TypeError):
        page, per_page = 1, 12
    return page, per_page


# ── GET /products/categories ──────────────────────────────────────────────────

@products.route('/categories', methods=['GET'])
def list_categories():
    """
    Return a list of all active categories.
    """
    categories = Category.query.filter_by(is_active=True).order_by(Category.name).all()
    return jsonify([c.to_dict() for c in categories]), 200


# ── GET /products ─────────────────────────────────────────────────────────────

@products.route('', methods=['GET'])
def list_products():
    """
    Return a paginated, filtered list of active products.

    Query params (all optional):
        category    int     filter by category_id
        min_price   float   minimum price
        max_price   float   maximum price
        rating      float   minimum avg_rating (0 = no filter)
        search      str     case-insensitive substring match on name
        sort        str     price_asc | price_desc | rating | newest | relevance
        page        int     page number (default: 1)
        per_page    int     results per page (default: 12, max: 50)

    Response 200:
        {
            products:    [ product.to_dict(), ... ],
            total:       int,
            page:        int,
            per_page:    int,
            total_pages: int
        }

    NOTE on rating filter:
        avg_rating is a Python property (computed from the reviews relationship).
        Filtering by rating must be done in Python after the SQL fetch.
        For very large catalogues this should be denormalised into a DB column;
        for this stage it's fine.
    """
    q = Product.query.filter(Product.status == 'active')

    # ── Category filter ───────────────────────────────────────────────────────
    category_val = request.args.get('category')
    if category_val:
        if category_val.isdigit():
            q = q.filter(Product.category_id == int(category_val))
        else:
            cat = Category.query.filter_by(slug=category_val).first()
            if cat:
                q = q.filter(Product.category_id == cat.id)
            else:
                q = q.filter(Product.id == -1) # force empty result if slug not found

    # ── Price range filter ────────────────────────────────────────────────────
    min_price = request.args.get('min_price')
    max_price = request.args.get('max_price')
    try:
        if min_price:
            q = q.filter(Product.price >= float(min_price))
        if max_price:
            q = q.filter(Product.price <= float(max_price))
    except ValueError:
        pass

    # ── Search filter (name only for now) ─────────────────────────────────────
    search = request.args.get('search', '').strip()
    if search:
        q = q.filter(Product.name.ilike(f'%{search}%'))

    # ── Sort ──────────────────────────────────────────────────────────────────
    sort = request.args.get('sort', 'relevance')
    if sort == 'price_asc':
        q = q.order_by(Product.price.asc())
    elif sort == 'price_desc':
        q = q.order_by(Product.price.desc())
    elif sort == 'newest':
        q = q.order_by(Product.created_at.desc())
    else:
        # relevance / rating → created_at desc as default ordering;
        # rating is filtered post-query (see below)
        q = q.order_by(Product.created_at.desc())

    # ── Fetch all (pre-rating filter) ─────────────────────────────────────────
    all_products = q.all()

    # ── Rating filter (post-query, computed property) ─────────────────────────
    min_rating = 0.0
    try:
        min_rating = float(request.args.get('rating', 0))
    except ValueError:
        pass

    if min_rating > 0:
        all_products = [p for p in all_products if p.avg_rating() >= min_rating]

    # ── Sort by rating post-filter if requested ───────────────────────────────
    if sort == 'rating':
        all_products.sort(key=lambda p: p.avg_rating(), reverse=True)

    # ── Paginate in Python (after rating filter) ──────────────────────────────
    page, per_page = _paginate_args()
    total         = len(all_products)
    total_pages   = max(1, -(-total // per_page))   # ceiling division
    start         = (page - 1) * per_page
    page_items    = all_products[start: start + per_page]

    return jsonify({
        "products":    [p.to_dict() for p in page_items],
        "total":       total,
        "page":        page,
        "per_page":    per_page,
        "total_pages": total_pages,
    }), 200


# ── GET /products/<id> ────────────────────────────────────────────────────────

@products.route('/<int:product_id>', methods=['GET'])
def get_product(product_id):
    """
    Return a single product including its images and computed fields.

    Response 200: product.to_dict()
    Response 404: { error: "Product not found." }
    """
    product = Product.query.filter_by(id=product_id)\
                           .filter(Product.status != 'deleted')\
                           .first()
    if not product:
        return jsonify({"error": "Product not found."}), 404

    return jsonify(product.to_dict()), 200


# ── POST /products ────────────────────────────────────────────────────────────

@products.route('', methods=['POST'])
@jwt_required()
def create_product():
    """
    Create a new product.  Requires an approved vendor account.

    Request body (JSON):
        name          str   required
        category_id   int   required
        price         float required
        description   str   optional
        compare_price float optional  — original/crossed-out price
        stock         int   optional  (default: 0)
        sku           str   optional  — must be unique if provided
        status        str   optional  — 'active' (default) | 'inactive'
        is_featured   bool  optional
        images        list  optional  — [{ image_url, is_primary, display_order }]

    Responses:
        201  product.to_dict()
        400  validation error
        403  not a vendor / vendor not approved
        404  category not found
    """
    user_id = int(get_jwt_identity())

    # ── Verify caller is an approved vendor ───────────────────────────────────
    user = User.query.get(user_id)
    if not user or user.role != 'vendor':
        return jsonify({"error": "Only vendors can create products."}), 403

    vendor = _get_vendor_profile(user_id)
    if not vendor:
        return jsonify({"error": "Vendor profile not found. Please complete your vendor application."}), 403
    if vendor.status != 'approved':
        return jsonify({"error": f"Your vendor account is '{vendor.status}'. Only approved vendors can list products."}), 403

    data = request.get_json(silent=True) or {}

    # ── Required fields ───────────────────────────────────────────────────────
    name        = (data.get('name') or '').strip()
    category_id = data.get('category_id')
    price       = data.get('price')

    if not name:
        return jsonify({"error": "Product name is required."}), 400
    if category_id is None:
        return jsonify({"error": "category_id is required."}), 400
    if price is None:
        return jsonify({"error": "price is required."}), 400

    try:
        price = float(price)
        if price < 0:
            raise ValueError
    except (ValueError, TypeError):
        return jsonify({"error": "price must be a positive number."}), 400

    # ── Validate category ─────────────────────────────────────────────────────
    category = Category.query.get(int(category_id))
    if not category or not category.is_active:
        return jsonify({"error": "Category not found or inactive."}), 404

    # ── Optional fields ───────────────────────────────────────────────────────
    compare_price = data.get('compare_price')
    if compare_price is not None:
        try:
            compare_price = float(compare_price)
        except (ValueError, TypeError):
            compare_price = None

    stock = 0
    try:
        stock = max(0, int(data.get('stock', 0)))
    except (ValueError, TypeError):
        stock = 0

    status = data.get('status', 'active')
    if status not in ('active', 'inactive'):
        status = 'active'

    sku         = (data.get('sku') or '').strip() or None
    is_featured = bool(data.get('is_featured', False))

    # ── Build the product ─────────────────────────────────────────────────────
    product = Product(
        vendor_id     = vendor.id,
        category_id   = category.id,
        name          = name,
        slug          = _unique_slug(name),
        description   = (data.get('description') or '').strip() or None,
        price         = price,
        compare_price = compare_price,
        stock         = stock,
        sku           = sku,
        status        = status,
        is_featured   = is_featured,
    )
    db.session.add(product)

    # ── Flush to get product.id before adding images ──────────────────────────
    try:
        db.session.flush()
    except IntegrityError as e:
        db.session.rollback()
        if 'sku' in str(e.orig):
            return jsonify({"error": "This SKU is already in use."}), 400
        return jsonify({"error": "A product with this name already exists."}), 400

    # ── Attach images ─────────────────────────────────────────────────────────
    images_data = data.get('images') or []
    for idx, img in enumerate(images_data):
        image_url = (img.get('image_url') or '').strip()
        if not image_url:
            continue
        product_image = ProductImage(
            product_id    = product.id,
            image_url     = image_url,
            is_primary    = bool(img.get('is_primary', idx == 0)),
            display_order = int(img.get('display_order', idx)),
        )
        db.session.add(product_image)

    db.session.commit()
    return jsonify(product.to_dict()), 201


# ── PUT /products/<id> ────────────────────────────────────────────────────────

@products.route('/<int:product_id>', methods=['PUT'])
@jwt_required()
def update_product(product_id):
    """
    Update a product.  Only the vendor who owns it (or an admin) may do so.

    Request body (JSON) — all fields optional, only provided fields are updated:
        name, description, price, compare_price, stock, sku,
        status, is_featured, category_id, images

    Passing `images` replaces all existing images for the product.

    Responses:
        200  updated product.to_dict()
        403  not authorised
        404  product not found
    """
    user_id = int(get_jwt_identity())
    user    = User.query.get(user_id)

    product = Product.query.filter_by(id=product_id)\
                           .filter(Product.status != 'deleted')\
                           .first()
    if not product:
        return jsonify({"error": "Product not found."}), 404

    # ── Authorisation: owner vendor or admin ──────────────────────────────────
    if user.role == 'vendor':
        vendor = _get_vendor_profile(user_id)
        if not vendor or vendor.id != product.vendor_id:
            return jsonify({"error": "You do not own this product."}), 403
    elif user.role != 'admin':
        return jsonify({"error": "Not authorised."}), 403

    data = request.get_json(silent=True) or {}

    # ── Apply only the fields that were sent ──────────────────────────────────
    if 'name' in data and data['name']:
        product.name = data['name'].strip()
        # regenerate slug only if name changes
        product.slug = _unique_slug(product.name)

    if 'description' in data:
        product.description = (data['description'] or '').strip() or None

    if 'price' in data:
        try:
            product.price = float(data['price'])
        except (ValueError, TypeError):
            return jsonify({"error": "Invalid price."}), 400

    if 'compare_price' in data:
        try:
            product.compare_price = float(data['compare_price']) if data['compare_price'] is not None else None
        except (ValueError, TypeError):
            product.compare_price = None

    if 'stock' in data:
        try:
            product.stock = max(0, int(data['stock']))
        except (ValueError, TypeError):
            pass

    if 'sku' in data:
        product.sku = (data['sku'] or '').strip() or None

    if 'status' in data and data['status'] in ('active', 'inactive'):
        product.status = data['status']

    if 'is_featured' in data:
        product.is_featured = bool(data['is_featured'])

    if 'category_id' in data:
        cat = Category.query.get(int(data['category_id']))
        if not cat or not cat.is_active:
            return jsonify({"error": "Category not found or inactive."}), 404
        product.category_id = cat.id

    product.updated_at = datetime.utcnow()

    # ── Replace images if provided ────────────────────────────────────────────
    if 'images' in data:
        # delete all existing images (cascade handles DB rows)
        for img in list(product.images):
            db.session.delete(img)
        db.session.flush()

        for idx, img in enumerate(data['images'] or []):
            image_url = (img.get('image_url') or '').strip()
            if not image_url:
                continue
            db.session.add(ProductImage(
                product_id    = product.id,
                image_url     = image_url,
                is_primary    = bool(img.get('is_primary', idx == 0)),
                display_order = int(img.get('display_order', idx)),
            ))

    try:
        db.session.commit()
    except IntegrityError as e:
        db.session.rollback()
        if 'sku' in str(e.orig):
            return jsonify({"error": "This SKU is already in use by another product."}), 400
        return jsonify({"error": "Update failed due to a conflict."}), 400

    return jsonify(product.to_dict()), 200


# ── DELETE /products/<id> ─────────────────────────────────────────────────────

@products.route('/<int:product_id>', methods=['DELETE'])
@jwt_required()
def delete_product(product_id):
    """
    Soft-delete a product by setting status='deleted'.
    The row is kept in the database (order history relies on it).
    Only the owning vendor or an admin may delete.

    Responses:
        200  { message: "Product deleted." }
        403  not authorised
        404  product not found
    """
    user_id = int(get_jwt_identity())
    user    = User.query.get(user_id)

    product = Product.query.filter_by(id=product_id)\
                           .filter(Product.status != 'deleted')\
                           .first()
    if not product:
        return jsonify({"error": "Product not found."}), 404

    if user.role == 'vendor':
        vendor = _get_vendor_profile(user_id)
        if not vendor or vendor.id != product.vendor_id:
            return jsonify({"error": "You do not own this product."}), 403
    elif user.role != 'admin':
        return jsonify({"error": "Not authorised."}), 403

    product.status     = 'deleted'
    product.updated_at = datetime.utcnow()
    db.session.commit()

    return jsonify({"message": "Product deleted."}), 200


# ── GET /products/<id>/reviews ────────────────────────────────────────────────

@products.route('/<int:product_id>/reviews', methods=['GET'])
def list_reviews(product_id):
    """
    Return all reviews for a product, ordered newest first.

    Response 200:
        {
            reviews:      [ review.to_dict(), ... ],
            total:        int,
            avg_rating:   float
        }
    Response 404: product not found
    """
    product = Product.query.filter_by(id=product_id)\
                           .filter(Product.status != 'deleted')\
                           .first()
    if not product:
        return jsonify({"error": "Product not found."}), 404

    reviews = Review.query.filter_by(product_id=product_id)\
                          .order_by(Review.created_at.desc())\
                          .all()

    avg = round(sum(r.rating for r in reviews) / len(reviews), 1) if reviews else 0

    return jsonify({
        "reviews":    [r.to_dict() for r in reviews],
        "total":      len(reviews),
        "avg_rating": avg,
    }), 200


# ── POST /products/<id>/reviews ───────────────────────────────────────────────

@products.route('/<int:product_id>/reviews', methods=['POST'])
@jwt_required()
def add_review(product_id):
    """
    Add a review for a product.
    Rules:
      - Caller must have role='customer'
      - One review per customer per product (unique_review constraint)
      - rating must be an integer 1–5

    Request body (JSON):
        rating   int   required  (1–5)
        comment  str   optional

    Responses:
        201  review.to_dict()
        400  validation error / already reviewed
        403  not a customer
        404  product not found
    """
    user_id = int(get_jwt_identity())
    user    = User.query.get(user_id)

    if user.role != 'customer':
        return jsonify({"error": "Only customers can leave reviews."}), 403

    product = Product.query.filter_by(id=product_id)\
                           .filter(Product.status == 'active')\
                           .first()
    if not product:
        return jsonify({"error": "Product not found."}), 404

    data   = request.get_json(silent=True) or {}
    rating = data.get('rating')

    if rating is None:
        return jsonify({"error": "rating is required."}), 400
    try:
        rating = int(rating)
        if not (1 <= rating <= 5):
            raise ValueError
    except (ValueError, TypeError):
        return jsonify({"error": "rating must be an integer between 1 and 5."}), 400

    comment = (data.get('comment') or '').strip() or None

    review = Review(
        product_id  = product.id,
        customer_id = user.id,
        rating      = rating,
        comment     = comment,
    )
    db.session.add(review)

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "You have already reviewed this product."}), 400

    return jsonify(review.to_dict()), 201
