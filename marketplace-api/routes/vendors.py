# ─────────────────────────────────────────────────────────────────────────────
# marketplace-api/routes/vendors.py
#
# Blueprint: vendors  (url_prefix='')
#
# Endpoints:
#   POST /vendors/apply          — apply to become a vendor (JWT required)
#   GET  /vendors/status         — get current user's vendor application status (JWT required)
#   GET  /vendor/products        — list products owned by the current vendor (JWT + vendor role)
#   GET  /vendor/stats           — vendor dashboard stats (JWT + vendor role)
#
# All "self" endpoints operate on the currently authenticated user's
# VendorProfile only.  Admin management of vendor profiles lives in
# routes/admin.py (approve / reject / list all).
#
# Stats shape (matches src/pages/vendor/Dashboard.jsx exactly):
#   {
#       totalProducts:  int,
#       totalOrders:    int,
#       monthlyRevenue: float,
#       pendingOrders:  int,
#       recentOrders:   [ { id, customer, items, amount, status, date }, ... ],
#       recentProducts: [ product.to_dict(), ... ]   (last 4)
#   }
# ─────────────────────────────────────────────────────────────────────────────

from datetime import datetime, date

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

from models.user import db, User
from models.vendor import VendorProfile
from models.product import Product
from models.order import Order, OrderItem

vendors = Blueprint('vendors', __name__, url_prefix='')


# ── INTERNAL HELPERS ──────────────────────────────────────────────────────────

def _require_vendor(user_id):
    """
    Return (user, vendor_profile) if the caller is an approved vendor.
    Returns (user, None) if they have no profile or are not a vendor role.
    Caller must check vendor is not None and handle the 403.
    """
    user   = User.query.get(user_id)
    if not user:
        return None, None
    vendor = VendorProfile.query.filter_by(user_id=user_id).first()
    return user, vendor


# ── POST /vendors/apply ───────────────────────────────────────────────────────

@vendors.route('/vendors/apply', methods=['POST'])
@jwt_required()
def apply():
    """
    Submit a vendor application for the current user.

    This endpoint:
      1. Updates the user's role to 'vendor' (if not already).
      2. Creates a VendorProfile with status='pending'.
      3. Returns the new profile dict.

    A user can only have one VendorProfile (enforced by UNIQUE on user_id).
    Re-applying after rejection re-submits the application (status → 'pending',
    rejection_reason cleared) rather than creating a duplicate row.

    Request body (JSON):
        shop_name           str   required
        shop_description    str   optional
        category            str   optional  — e.g. "Electronics", "Fashion"
        bank_account_holder str   optional
        bank_name           str   optional
        bank_account_number str   optional
        bank_ifsc           str   optional

    Responses:
        201  vendor_profile.to_dict()               — new application submitted
        200  vendor_profile.to_dict()               — re-application after rejection
        400  { error: "..." }                        — missing shop_name
        409  { error: "..." }                        — already pending or approved
    """
    user_id = int(get_jwt_identity())
    user    = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    data      = request.get_json(silent=True) or {}
    shop_name = (data.get('shop_name') or '').strip()

    if not shop_name:
        return jsonify({"error": "shop_name is required."}), 400

    # ── Check for existing profile ─────────────────────────────────────────────
    existing = VendorProfile.query.filter_by(user_id=user_id).first()

    if existing:
        if existing.status in ('pending', 'approved'):
            return jsonify({
                "error": f"You already have a vendor application with status '{existing.status}'."
            }), 409

        # status == 'rejected' → allow re-application; update the existing row
        existing.shop_name           = shop_name
        existing.shop_description    = (data.get('shop_description') or '').strip() or None
        existing.category            = (data.get('category') or '').strip() or None
        existing.bank_account_holder = (data.get('bank_account_holder') or '').strip() or None
        existing.bank_name           = (data.get('bank_name') or '').strip() or None
        existing.bank_account_number = (data.get('bank_account_number') or '').strip() or None
        existing.bank_ifsc           = (data.get('bank_ifsc') or '').strip() or None
        existing.status              = 'pending'
        existing.rejection_reason    = None

        # Ensure user role is 'vendor'
        user.role = 'vendor'
        db.session.commit()
        return jsonify(existing.to_dict()), 200

    # ── Create new profile ─────────────────────────────────────────────────────
    profile = VendorProfile(
        user_id             = user_id,
        shop_name           = shop_name,
        shop_description    = (data.get('shop_description') or '').strip() or None,
        category            = (data.get('category') or '').strip() or None,
        bank_account_holder = (data.get('bank_account_holder') or '').strip() or None,
        bank_name           = (data.get('bank_name') or '').strip() or None,
        bank_account_number = (data.get('bank_account_number') or '').strip() or None,
        bank_ifsc           = (data.get('bank_ifsc') or '').strip() or None,
        status              = 'pending',
        commission_rate     = 10.0,
    )
    db.session.add(profile)

    # Mark user as vendor role so they see the vendor UI
    user.role = 'vendor'

    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "A vendor profile already exists for this account."}), 409

    return jsonify(profile.to_dict()), 201


# ── GET /vendors/status ───────────────────────────────────────────────────────

@vendors.route('/vendors/status', methods=['GET'])
@jwt_required()
def vendor_status():
    """
    Return the current user's vendor application status.

    Responses:
        200  {
                 has_profile:      bool,
                 status:           str | null,     — 'pending'|'approved'|'rejected'|null
                 shop_name:        str | null,
                 rejection_reason: str | null,
                 vendor_profile:   vendor.to_dict() | null
             }
    """
    user_id = int(get_jwt_identity())
    vendor  = VendorProfile.query.filter_by(user_id=user_id).first()

    if not vendor:
        return jsonify({
            "has_profile":      False,
            "status":           None,
            "shop_name":        None,
            "rejection_reason": None,
            "vendor_profile":   None,
        }), 200

    return jsonify({
        "has_profile":      True,
        "status":           vendor.status,
        "shop_name":        vendor.shop_name,
        "rejection_reason": vendor.rejection_reason,
        "vendor_profile":   vendor.to_dict(),
    }), 200


# ── PUT /vendors/me ───────────────────────────────────────────────────────────

@vendors.route('/vendors/me', methods=['PUT'])
@jwt_required()
def update_vendor_profile():
    """
    Update the current vendor's editable profile fields.

    Only the vendor who owns the profile may call this.
    Admin-controlled fields (status, commission_rate, rejection_reason) are
    silently ignored even if sent — they require admin endpoints.

    Allowed fields (all optional — only sent keys are updated):
        shop_name           str   min 1 char
        shop_description    str   pass null/empty to clear
        category            str   pass null/empty to clear
        bank_account_holder str   pass null/empty to clear
        bank_name           str   pass null/empty to clear
        bank_account_number str   pass null/empty to clear
        bank_ifsc           str   pass null/empty to clear

    Responses:
        200  vendor_profile.to_dict()
        400  { error: "..." }   — validation error (e.g. empty shop_name)
        403  no vendor profile found
    """
    user_id = int(get_jwt_identity())
    vendor  = VendorProfile.query.filter_by(user_id=user_id).first()

    if not vendor:
        return jsonify({"error": "No vendor profile found. Please apply first."}), 403

    data = request.get_json(silent=True) or {}

    # ── shop_name: required to be non-empty if sent ───────────────────────────
    if 'shop_name' in data:
        name = (data['shop_name'] or '').strip()
        if not name:
            return jsonify({"error": "Shop name cannot be empty."}), 400
        vendor.shop_name = name

    # ── Optional text fields — pass null/empty string to clear ───────────────
    if 'shop_description' in data:
        vendor.shop_description = (data['shop_description'] or '').strip() or None

    if 'category' in data:
        vendor.category = (data['category'] or '').strip() or None

    if 'bank_account_holder' in data:
        vendor.bank_account_holder = (data['bank_account_holder'] or '').strip() or None

    if 'bank_name' in data:
        vendor.bank_name = (data['bank_name'] or '').strip() or None

    if 'bank_account_number' in data:
        vendor.bank_account_number = (data['bank_account_number'] or '').strip() or None

    if 'bank_ifsc' in data:
        vendor.bank_ifsc = (data['bank_ifsc'] or '').strip() or None

    db.session.commit()
    return jsonify(vendor.to_dict()), 200


# ── GET /vendors/products ─────────────────────────────────────────────────────

@vendors.route('/vendor/products', methods=['GET'])
@jwt_required()
def vendor_products():
    """
    Return all non-deleted products owned by the current vendor.
    Supports optional status filter and pagination.

    Query params:
        status    str   'active' | 'inactive' | 'all'  (default: 'all')
        page      int   (default: 1)
        per_page  int   (default: 20, max: 50)

    Responses:
        200  { products: [...], total: int, page: int, per_page: int, total_pages: int }
        403  not a vendor
    """
    user_id      = int(get_jwt_identity())
    user, vendor = _require_vendor(user_id)

    if not user or user.role != 'vendor':
        return jsonify({"error": "Vendor access required."}), 403
    if not vendor:
        return jsonify({"error": "No vendor profile found. Please apply first."}), 403

    # ── Base query ────────────────────────────────────────────────────────────
    q = Product.query.filter_by(vendor_id=vendor.id)\
                     .filter(Product.status != 'deleted')

    # Optional status filter
    status_filter = request.args.get('status', 'all')
    if status_filter in ('active', 'inactive'):
        q = q.filter(Product.status == status_filter)

    q = q.order_by(Product.created_at.desc())

    # ── Pagination ────────────────────────────────────────────────────────────
    try:
        page     = max(1, int(request.args.get('page', 1)))
        per_page = min(50, max(1, int(request.args.get('per_page', 20))))
    except (ValueError, TypeError):
        page, per_page = 1, 20

    total       = q.count()
    total_pages = max(1, -(-total // per_page))
    items       = q.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        "products":    [p.to_dict() for p in items],
        "total":       total,
        "page":        page,
        "per_page":    per_page,
        "total_pages": total_pages,
    }), 200


# ── GET /vendors/stats ────────────────────────────────────────────────────────

@vendors.route('/vendor/stats', methods=['GET'])
@jwt_required()
def vendor_stats():
    """
    Return dashboard statistics for the current vendor.

    Stats shape matches src/pages/vendor/Dashboard.jsx exactly:
        {
            totalProducts:  int     — active + inactive (not deleted)
            totalOrders:    int     — distinct orders containing this vendor's items
            monthlyRevenue: float   — sum of order_items.total_price for this vendor
                                      where the parent order was placed in the current
                                      calendar month and is NOT cancelled
            pendingOrders:  int     — distinct orders with status='pending' containing
                                      this vendor's items
            recentOrders:   [       — last 5 orders (newest first)
                {
                    id:       int,
                    customer: str,      — shipping_name snapshot
                    items:    int,      — count of this vendor's line items in the order
                    amount:   float,    — sum of this vendor's line items in the order
                    status:   str,
                    date:     str       — ISO date string
                }, ...
            ]
            recentProducts: [ product.to_dict(), ... ]  — last 4 (newest first)
        }

    Responses:
        200  stats dict above
        403  not a vendor
    """
    user_id      = int(get_jwt_identity())
    user, vendor = _require_vendor(user_id)

    if not user or user.role != 'vendor':
        return jsonify({"error": "Vendor access required."}), 403
    if not vendor:
        return jsonify({"error": "No vendor profile found. Please apply first."}), 403

    vendor_id = vendor.id

    # ── 1. Total products (active + inactive, not deleted) ────────────────────
    total_products = Product.query.filter_by(vendor_id=vendor_id)\
                                  .filter(Product.status != 'deleted')\
                                  .count()

    # ── 2. All order IDs that contain at least one of this vendor's items ─────
    vendor_order_ids_q = db.session.query(OrderItem.order_id.distinct())\
                                   .filter(OrderItem.vendor_id == vendor_id)
    vendor_order_ids   = [row[0] for row in vendor_order_ids_q.all()]

    total_orders   = len(vendor_order_ids)
    pending_orders = 0
    if vendor_order_ids:
        pending_orders = Order.query.filter(
            Order.id.in_(vendor_order_ids),
            Order.status == 'pending'
        ).count()

    # ── 3. Monthly revenue (current calendar month, non-cancelled orders) ─────
    now        = datetime.utcnow()
    month_start = datetime(now.year, now.month, 1)

    monthly_revenue_row = db.session.query(
        func.coalesce(func.sum(OrderItem.total_price), 0.0)
    ).join(
        Order, Order.id == OrderItem.order_id
    ).filter(
        OrderItem.vendor_id == vendor_id,
        Order.created_at   >= month_start,
        Order.status       != 'cancelled',
    ).first()

    monthly_revenue = float(monthly_revenue_row[0]) if monthly_revenue_row else 0.0

    # ── 4. Recent orders (last 5, newest first) ───────────────────────────────
    recent_orders_data = []
    if vendor_order_ids:
        recent_orders = Order.query.filter(
            Order.id.in_(vendor_order_ids)
        ).order_by(Order.created_at.desc()).limit(5).all()

        for order in recent_orders:
            # Count and sum only this vendor's items in the order
            vendor_items = [item for item in order.items if item.vendor_id == vendor_id]
            vendor_amount = sum(item.total_price for item in vendor_items)
            recent_orders_data.append({
                "id":       order.id,
                "customer": order.shipping_name,   # snapshot name at time of order
                "items":    len(vendor_items),
                "amount":   vendor_amount,
                "status":   order.status,
                "date":     order.created_at.date().isoformat(),
            })

    # ── 5. Recent products (last 4) ───────────────────────────────────────────
    recent_products = Product.query.filter_by(vendor_id=vendor_id)\
                                   .filter(Product.status != 'deleted')\
                                   .order_by(Product.created_at.desc())\
                                   .limit(4).all()

    return jsonify({
        "totalProducts":  total_products,
        "totalOrders":    total_orders,
        "monthlyRevenue": monthly_revenue,
        "pendingOrders":  pending_orders,
        "recentOrders":   recent_orders_data,
        "recentProducts": [p.to_dict() for p in recent_products],
    }), 200
