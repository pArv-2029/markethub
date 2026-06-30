# ─────────────────────────────────────────────────────────────────────────────
# marketplace-api/routes/orders.py
#
# Blueprint: orders  (url_prefix='')
#
# Endpoints:
#   POST /orders              — place a new order (JWT, customer role)
#   GET  /orders              — list current user's orders (JWT)
#   GET  /orders/<id>         — order detail (JWT; own order | vendor with item | admin)
#   GET  /vendor/orders       — orders containing current vendor's items (JWT, vendor role)
#   PUT  /orders/<id>/status  — update order status (JWT, vendor role or admin)
#
# Cart-to-Order flow (POST /orders):
#   Client sends:
#     {
#         items: [{ product_id, quantity }, ...],   ← from cartStore
#         shipping: {
#             name, phone, address, city, state, pincode
#         },
#         payment_method: "cod" | "online"   (default "cod")
#     }
#   Server:
#     1. Validates each product exists, is active, has enough stock
#     2. Creates Order + OrderItem rows (price locked at current product.price)
#     3. Decrements stock on each product
#     4. Returns order.to_dict()
#
# Status transition rules (vendor-driven, forward-only):
#   pending → processing → shipped → delivered
#   Any status → cancelled  (customer on own order, or admin only)
#
# Vendor order shape (matches src/pages/vendor/Orders.jsx):
#   { id, customer, items, amount, status, date }
# ─────────────────────────────────────────────────────────────────────────────

from datetime import datetime

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

from models.user import db, User
from models.product import Product
from models.order import Order, OrderItem
from models.vendor import VendorProfile

orders = Blueprint('orders', __name__, url_prefix='')


# ── INTERNAL HELPERS ──────────────────────────────────────────────────────────

# Valid forward-only status transitions a vendor can apply
_VENDOR_TRANSITIONS = {
    'pending':    {'processing', 'shipped', 'delivered'},
    'processing': {'shipped', 'delivered'},
    'shipped':    {'delivered'},
    'delivered':  set(),
    'cancelled':  set(),
}

def _get_vendor(user_id):
    """Return the VendorProfile for this user_id, or None."""
    return VendorProfile.query.filter_by(user_id=user_id).first()


# ── POST /orders ──────────────────────────────────────────────────────────────

@orders.route('/orders', methods=['POST'])
@jwt_required()
def place_order():
    """
    Place a new order from the items in the request body.

    Request body (JSON):
        items: [
            { product_id: int, quantity: int },
            ...
        ]
        shipping: {
            name:    str   (maps to shipping_name)
            phone:   str   (maps to shipping_phone)
            address: str   (maps to shipping_address)
            city:    str
            state:   str
            pincode: str
        }
        payment_method: str   (default "cod")

    Validations:
        - At least one item required
        - Each product must exist, be active, have stock >= quantity
        - All shipping fields are required

    On success:
        - Locks price at product.price at time of order (unit_price)
        - Decrements product.stock by quantity
        - Creates one OrderItem per cart line (vendor_id from product.vendor_id)
        - Returns 201 with order.to_dict()

    Responses:
        201  order.to_dict()
        400  validation error
        422  stock insufficient for a product
    """
    user_id = int(get_jwt_identity())

    data     = request.get_json(silent=True) or {}
    items    = data.get('items') or []
    shipping = data.get('shipping') or {}
    pay_method = (data.get('payment_method') or 'cod').strip().lower()
    if pay_method not in ('cod', 'online'):
        pay_method = 'cod'

    # ── Validate items list ───────────────────────────────────────────────────
    if not items:
        return jsonify({"error": "Order must contain at least one item."}), 400

    # ── Validate shipping fields ──────────────────────────────────────────────
    required_shipping = ('name', 'phone', 'address', 'city', 'state', 'pincode')
    missing = [f for f in required_shipping if not (shipping.get(f) or '').strip()]
    if missing:
        return jsonify({"error": f"Missing shipping fields: {', '.join(missing)}"}), 400

    # ── Resolve products and check stock ──────────────────────────────────────
    resolved_items = []   # list of (product, quantity)

    for line in items:
        try:
            product_id = int(line['product_id'])
            quantity   = int(line['quantity'])
        except (KeyError, ValueError, TypeError):
            return jsonify({"error": "Each item must have a valid product_id and quantity."}), 400

        if quantity < 1:
            return jsonify({"error": f"Quantity for product {product_id} must be at least 1."}), 400

        product = Product.query.filter_by(id=product_id, status='active').first()
        if not product:
            return jsonify({"error": f"Product {product_id} not found or no longer available."}), 400

        if product.stock < quantity:
            return jsonify({
                "error":     f"Insufficient stock for '{product.name}'.",
                "available": product.stock,
                "requested": quantity,
            }), 422

        resolved_items.append((product, quantity))

    # ── Calculate total ───────────────────────────────────────────────────────
    total_amount = sum(p.price * q for p, q in resolved_items)

    # ── Calculate commission amount ───────────────────────────────────────────
    # Use each product's vendor commission_rate (locked at order time).
    # For multi-vendor orders: weighted average rate across vendor revenues.
    # Falls back to 10.0% if vendor profile cannot be resolved.
    vendor_revenue: dict = {}   # vendor_id → (VendorProfile | None, subtotal)
    for product, quantity in resolved_items:
        vid = product.vendor_id
        if vid not in vendor_revenue:
            vendor_revenue[vid] = (VendorProfile.query.get(vid), 0.0)
        vp, sub = vendor_revenue[vid]
        vendor_revenue[vid] = (vp, sub + product.price * quantity)

    total_commission = 0.0
    for vid, (vp, subtotal) in vendor_revenue.items():
        rate = vp.commission_rate if vp else 10.0
        total_commission += subtotal * (rate / 100.0)
    commission_amount = round(total_commission, 2)

    # ── Create Order row ──────────────────────────────────────────────────────
    order = Order(
        customer_id       = user_id,
        status            = 'pending',
        total_amount      = round(total_amount, 2),
        commission_amount = commission_amount,
        shipping_name     = shipping['name'].strip(),
        shipping_phone    = shipping['phone'].strip(),
        shipping_address  = shipping['address'].strip(),
        shipping_city     = shipping['city'].strip(),
        shipping_state    = shipping['state'].strip(),
        shipping_pincode  = shipping['pincode'].strip(),
        payment_method    = pay_method,
        payment_status    = 'pending',
    )
    db.session.add(order)
    db.session.flush()   # get order.id before inserting items

    # ── Create OrderItem rows + decrement stock ───────────────────────────────
    for product, quantity in resolved_items:
        unit_price  = product.price          # lock price at time of order
        total_price = round(unit_price * quantity, 2)

        order_item = OrderItem(
            order_id    = order.id,
            product_id  = product.id,
            vendor_id   = product.vendor_id,   # vendor_profiles.id
            quantity    = quantity,
            unit_price  = unit_price,
            total_price = total_price,
        )
        db.session.add(order_item)

        # Decrement stock
        product.stock -= quantity

    db.session.commit()
    return jsonify(order.to_dict()), 201


# ── GET /orders ───────────────────────────────────────────────────────────────

@orders.route('/orders', methods=['GET'])
@jwt_required()
def get_my_orders():
    """
    Return all orders placed by the current customer, newest first.
    Admins see all orders.

    Query params:
        status    str   filter by status (optional)
        page      int   (default: 1)
        per_page  int   (default: 10, max: 50)

    Response 200:
        { orders: [...], total: int, page: int, per_page: int, total_pages: int }
    """
    user_id = int(get_jwt_identity())
    user    = User.query.get(user_id)

    # Base query — admin sees all, customer sees own
    if user and user.role == 'admin':
        q = Order.query
    else:
        q = Order.query.filter_by(customer_id=user_id)

    # Optional status filter
    status = request.args.get('status', '').strip().lower()
    if status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled'):
        q = q.filter(Order.status == status)

    q = q.order_by(Order.created_at.desc())

    # Pagination
    try:
        page     = max(1, int(request.args.get('page', 1)))
        per_page = min(50, max(1, int(request.args.get('per_page', 10))))
    except (ValueError, TypeError):
        page, per_page = 1, 10

    total       = q.count()
    total_pages = max(1, -(-total // per_page))
    items       = q.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        "orders":      [o.to_dict() for o in items],
        "total":       total,
        "page":        page,
        "per_page":    per_page,
        "total_pages": total_pages,
    }), 200


# ── GET /orders/<id> ──────────────────────────────────────────────────────────

@orders.route('/orders/<int:order_id>', methods=['GET'])
@jwt_required()
def get_order(order_id):
    """
    Return full order detail.

    Access rules:
      - The customer who placed the order
      - Any approved vendor who has at least one OrderItem in this order
      - Admin

    Response 200:  order.to_dict()
    Response 403:  not authorised
    Response 404:  order not found
    """
    user_id = int(get_jwt_identity())
    user    = User.query.get(user_id)
    order   = Order.query.get(order_id)

    if not order:
        return jsonify({"error": "Order not found."}), 404

    # ── Authorisation check ───────────────────────────────────────────────────
    authorised = False

    if user.role == 'admin':
        authorised = True
    elif order.customer_id == user_id:
        authorised = True
    elif user.role == 'vendor':
        vendor = _get_vendor(user_id)
        if vendor:
            # Check if any item in this order belongs to this vendor
            has_item = any(item.vendor_id == vendor.id for item in order.items)
            authorised = has_item

    if not authorised:
        return jsonify({"error": "You do not have access to this order."}), 403

    return jsonify(order.to_dict()), 200


# ── GET /vendor/orders ────────────────────────────────────────────────────────

@orders.route('/vendor/orders', methods=['GET'])
@jwt_required()
def vendor_orders():
    """
    Return orders that contain at least one item from the current vendor.
    Response shape matches src/pages/vendor/Orders.jsx:
        {
            orders: [
                {
                    id:       int,
                    customer: str,    — shipping_name snapshot
                    items:    int,    — count of this vendor's line items in the order
                    amount:   float,  — sum of this vendor's line items
                    status:   str,
                    date:     str     — ISO date string (YYYY-MM-DD)
                }, ...
            ],
            total: int
        }

    Query params:
        status    str   filter by order status (optional)
        page      int   (default: 1)
        per_page  int   (default: 20, max: 50)

    Responses:
        200  { orders, total, page, per_page, total_pages }
        403  not a vendor / no profile
    """
    user_id = int(get_jwt_identity())
    user    = User.query.get(user_id)

    if not user or user.role != 'vendor':
        return jsonify({"error": "Vendor access required."}), 403

    vendor = _get_vendor(user_id)
    if not vendor:
        return jsonify({"error": "No vendor profile found. Please apply first."}), 403

    # ── Find distinct order IDs that contain this vendor's items ─────────────
    vendor_order_ids_q = db.session.query(OrderItem.order_id.distinct())\
                                   .filter(OrderItem.vendor_id == vendor.id)
    vendor_order_ids = [row[0] for row in vendor_order_ids_q.all()]

    if not vendor_order_ids:
        return jsonify({
            "orders":      [],
            "total":       0,
            "page":        1,
            "per_page":    20,
            "total_pages": 1,
        }), 200

    # ── Query those orders with optional status filter ────────────────────────
    q = Order.query.filter(Order.id.in_(vendor_order_ids))

    status = request.args.get('status', '').strip().lower()
    if status in ('pending', 'processing', 'shipped', 'delivered', 'cancelled'):
        q = q.filter(Order.status == status)

    q = q.order_by(Order.created_at.desc())

    # ── Pagination ────────────────────────────────────────────────────────────
    try:
        page     = max(1, int(request.args.get('page', 1)))
        per_page = min(50, max(1, int(request.args.get('per_page', 20))))
    except (ValueError, TypeError):
        page, per_page = 1, 20

    total       = q.count()
    total_pages = max(1, -(-total // per_page))
    page_orders = q.offset((page - 1) * per_page).limit(per_page).all()

    # ── Build vendor-scoped order rows ────────────────────────────────────────
    result = []
    for order in page_orders:
        vendor_items  = [item for item in order.items if item.vendor_id == vendor.id]
        vendor_amount = sum(item.total_price for item in vendor_items)
        result.append({
            "id":       order.id,
            "customer": order.shipping_name,
            "items":    len(vendor_items),
            "amount":   round(vendor_amount, 2),
            "status":   order.status,
            "date":     order.created_at.date().isoformat(),
        })

    return jsonify({
        "orders":      result,
        "total":       total,
        "page":        page,
        "per_page":    per_page,
        "total_pages": total_pages,
    }), 200


# ── PUT /orders/<id>/status ───────────────────────────────────────────────────

@orders.route('/orders/<int:order_id>/status', methods=['PUT'])
@jwt_required()
def update_order_status(order_id):
    """
    Update the status of an order.

    Caller rules:
      - Vendor: may only move forward (pending→processing→shipped→delivered)
                and only if the order contains their items.
                Vendors cannot cancel orders.
      - Admin:  may set any valid status including 'cancelled'.
      - Customer: may cancel their own order only if status is 'pending'.

    Request body (JSON):
        { "status": "processing" | "shipped" | "delivered" | "cancelled" }

    Responses:
        200  order.to_dict()
        400  invalid status or illegal transition
        403  not authorised
        404  order not found
    """
    user_id = int(get_jwt_identity())
    user    = User.query.get(user_id)
    order   = Order.query.get(order_id)

    if not order:
        return jsonify({"error": "Order not found."}), 404

    data       = request.get_json(silent=True) or {}
    new_status = (data.get('status') or '').strip().lower()

    valid_statuses = ('pending', 'processing', 'shipped', 'delivered', 'cancelled')
    if new_status not in valid_statuses:
        return jsonify({"error": f"Invalid status '{new_status}'. Must be one of: {', '.join(valid_statuses)}."}), 400

    current_status = order.status

    # ── Role-based authorisation and transition rules ─────────────────────────
    if user.role == 'admin':
        # Admin can set any status
        pass

    elif user.role == 'vendor':
        vendor = _get_vendor(user_id)
        if not vendor:
            return jsonify({"error": "No vendor profile found."}), 403

        # Vendor must have items in this order
        has_item = any(item.vendor_id == vendor.id for item in order.items)
        if not has_item:
            return jsonify({"error": "This order does not contain your products."}), 403

        # Vendors cannot cancel
        if new_status == 'cancelled':
            return jsonify({"error": "Vendors cannot cancel orders. Contact admin."}), 403

        # Enforce forward-only transitions
        allowed = _VENDOR_TRANSITIONS.get(current_status, set())
        if new_status not in allowed:
            return jsonify({
                "error": f"Cannot move order from '{current_status}' to '{new_status}'.",
                "allowed_next": list(allowed),
            }), 400

    elif order.customer_id == user_id:
        # Customer can only cancel their own pending order
        if new_status != 'cancelled':
            return jsonify({"error": "Customers can only cancel their own orders."}), 403
        if current_status != 'pending':
            return jsonify({"error": f"Cannot cancel an order that is already '{current_status}'."}), 400

    else:
        return jsonify({"error": "Not authorised to update this order."}), 403

    # ── Apply the status change ───────────────────────────────────────────────
    order.status     = new_status
    order.updated_at = datetime.utcnow()

    # If cancelled, restore stock for each item
    if new_status == 'cancelled' and current_status != 'cancelled':
        for item in order.items:
            if item.product:
                item.product.stock += item.quantity

    db.session.commit()
    return jsonify(order.to_dict()), 200
