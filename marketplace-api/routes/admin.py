# ─────────────────────────────────────────────────────────────────────────────
# marketplace-api/routes/admin.py
#
# Blueprint: admin  (url_prefix='/admin')
#
# Endpoints (all require JWT + role='admin'):
#   GET /admin/vendors/pending     — list vendors with status 'pending'
#   GET /admin/vendors             — list all vendors
#   PUT /admin/vendors/<id>/approve — approve a vendor
#   PUT /admin/vendors/<id>/reject  — reject a vendor (accepts reason)
#   GET /admin/products            — list all products across the platform
#   GET /admin/orders              — list all orders across the platform
#   GET /admin/stats               — platform totals for Dashboard
#   GET /admin/commissions         — commission breakdown per vendor
# ─────────────────────────────────────────────────────────────────────────────

from datetime import datetime, date
from functools import wraps

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from sqlalchemy import func
from sqlalchemy.orm import joinedload

from models.user import db, User
from models.vendor import VendorProfile
from models.product import Product
from models.order import Order, OrderItem

admin = Blueprint('admin', __name__, url_prefix='/admin')


# ── INTERNAL HELPERS ──────────────────────────────────────────────────────────

def admin_required():
    """Decorator to require that the current user has the 'admin' role."""
    def wrapper(fn):
        @wraps(fn)
        @jwt_required()
        def decorator(*args, **kwargs):
            user_id = int(get_jwt_identity())
            user = User.query.get(user_id)
            if not user or user.role != 'admin':
                return jsonify({"error": "Admin access required."}), 403
            return fn(*args, **kwargs)
        return decorator
    return wrapper

def _paginate_args():
    try:
        page = max(1, int(request.args.get('page', 1)))
        per_page = min(100, max(1, int(request.args.get('per_page', 20))))
    except (ValueError, TypeError):
        page, per_page = 1, 20
    return page, per_page


# ── VENDORS ───────────────────────────────────────────────────────────────────

@admin.route('/vendors/pending', methods=['GET'])
@admin_required()
def get_pending_vendors():
    """
    Return all vendors with status='pending'.
    Response shape tailored for the admin dashboard pending vendors list.
    """
    vendors = VendorProfile.query.filter_by(status='pending')\
                                 .order_by(VendorProfile.created_at.asc())\
                                 .all()

    result = []
    for v in vendors:
        user = User.query.get(v.user_id)
        result.append({
            "id":       v.id,
            "shopName": v.shop_name,
            "owner":    user.username if user else "Unknown",
            "email":    user.email if user else "Unknown",
            "applied":  v.created_at.date().isoformat(),
            "status":   v.status,
        })
    return jsonify(result), 200


@admin.route('/vendors', methods=['GET'])
@admin_required()
def get_all_vendors():
    """
    Return a paginated list of all vendors.
    """
    page, per_page = _paginate_args()
    q = VendorProfile.query.order_by(VendorProfile.created_at.desc())

    total = q.count()
    items = q.offset((page - 1) * per_page).limit(per_page).all()

    result = []
    for v in items:
        # Include basic user info
        user = User.query.get(v.user_id)
        v_dict = v.to_dict()
        v_dict['owner_username'] = user.username if user else None
        v_dict['owner_email'] = user.email if user else None
        result.append(v_dict)

    return jsonify({
        "vendors":     result,
        "total":       total,
        "page":        page,
        "per_page":    per_page,
        "total_pages": max(1, -(-total // per_page))
    }), 200


@admin.route('/vendors/<int:vendor_id>/approve', methods=['PUT'])
@admin_required()
def approve_vendor(vendor_id):
    """
    Approve a vendor application.
    """
    vendor = VendorProfile.query.get(vendor_id)
    if not vendor:
        return jsonify({"error": "Vendor not found."}), 404

    vendor.status = 'approved'
    vendor.rejection_reason = None
    db.session.commit()

    return jsonify(vendor.to_dict()), 200


@admin.route('/vendors/<int:vendor_id>/reject', methods=['PUT'])
@admin_required()
def reject_vendor(vendor_id):
    """
    Reject a vendor application. Accepts an optional rejection reason.
    """
    vendor = VendorProfile.query.get(vendor_id)
    if not vendor:
        return jsonify({"error": "Vendor not found."}), 404

    data = request.get_json(silent=True) or {}
    reason = (data.get('reason') or '').strip()

    vendor.status = 'rejected'
    vendor.rejection_reason = reason if reason else None
    db.session.commit()

    return jsonify(vendor.to_dict()), 200


# ── PRODUCTS & ORDERS ─────────────────────────────────────────────────────────

@admin.route('/products', methods=['GET'])
@admin_required()
def get_all_products():
    """
    Return all products across the platform (excluding deleted by default).
    """
    page, per_page = _paginate_args()
    
    status_filter = request.args.get('status', 'not_deleted')
    q = Product.query
    if status_filter == 'not_deleted':
        q = q.filter(Product.status != 'deleted')
    elif status_filter in ('active', 'inactive', 'deleted'):
        q = q.filter(Product.status == status_filter)

    q = q.order_by(Product.created_at.desc())

    total = q.count()
    items = q.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        "products":    [p.to_dict() for p in items],
        "total":       total,
        "page":        page,
        "per_page":    per_page,
        "total_pages": max(1, -(-total // per_page))
    }), 200


@admin.route('/orders', methods=['GET'])
@admin_required()
def get_all_orders():
    """
    Return all orders across the platform.
    """
    page, per_page = _paginate_args()
    
    status_filter = request.args.get('status', '').strip().lower()
    q = Order.query
    if status_filter in ('pending', 'processing', 'shipped', 'delivered', 'cancelled'):
        q = q.filter(Order.status == status_filter)

    q = q.order_by(Order.created_at.desc())

    total = q.count()
    items = q.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        "orders":      [o.to_dict() for o in items],
        "total":       total,
        "page":        page,
        "per_page":    per_page,
        "total_pages": max(1, -(-total // per_page))
    }), 200


# ── STATS & COMMISSIONS ───────────────────────────────────────────────────────

@admin.route('/stats', methods=['GET'])
@admin_required()
def get_stats():
    """
    Return platform-wide statistics for the Admin Dashboard.
    Matches src/pages/admin/Dashboard.jsx fields:
      totalUsers, totalVendors, totalProducts, totalRevenue,
      pendingVendors, ordersToday, revenueToday, pendingVendorsList, recentOrders
    """
    now = datetime.utcnow()
    today_start = datetime(now.year, now.month, now.day)

    total_users    = User.query.count()
    total_vendors  = VendorProfile.query.count()
    total_products = Product.query.filter(Product.status != 'deleted').count()
    
    # Revenue = sum of Order.total_amount for non-cancelled orders
    rev_row = db.session.query(func.coalesce(func.sum(Order.total_amount), 0.0))\
                        .filter(Order.status != 'cancelled').first()
    total_revenue = float(rev_row[0]) if rev_row else 0.0

    pending_vendors = VendorProfile.query.filter_by(status='pending').count()

    # Today's orders
    orders_today = Order.query.filter(Order.created_at >= today_start).count()
    
    rev_today_row = db.session.query(func.coalesce(func.sum(Order.total_amount), 0.0))\
                              .filter(Order.status != 'cancelled', Order.created_at >= today_start).first()
    revenue_today = float(rev_today_row[0]) if rev_today_row else 0.0

    # Recent Orders (last 5)
    recent_orders_q = Order.query.order_by(Order.created_at.desc()).limit(5).all()
    recent_orders = []
    for o in recent_orders_q:
        # Determine vendor name(s) for the order
        vendor_ids = {item.vendor_id for item in o.items}
        if len(vendor_ids) == 1:
            v = VendorProfile.query.get(list(vendor_ids)[0])
            vendor_name = v.shop_name if v else "Unknown"
        elif len(vendor_ids) > 1:
            vendor_name = "Multiple Vendors"
        else:
            vendor_name = "None"

        recent_orders.append({
            "id":       f"ORD-{o.id}",  # formatted for UI
            "customer": o.shipping_name,
            "vendor":   vendor_name,
            "items":    sum(item.quantity for item in o.items),
            "amount":   o.total_amount,
            "status":   o.status,
            "date":     o.created_at.date().isoformat()
        })

    return jsonify({
        "totalUsers":     total_users,
        "totalVendors":   total_vendors,
        "totalProducts":  total_products,
        "totalRevenue":   total_revenue,
        "pendingVendors": pending_vendors,
        "ordersToday":    orders_today,
        "revenueToday":   revenue_today,
        "recentOrders":   recent_orders
    }), 200


@admin.route('/commissions', methods=['GET'])
@admin_required()
def get_commissions():
    """
    Return commission breakdown per vendor for the Commissions page.

    Response shape (matches Commissions.jsx expectations):
    {
        "vendors": [
            {
                "id":         int,
                "vendor":     str,   -- shop_name
                "orders":     int,   -- distinct non-cancelled orders with this vendor's items
                "revenue":    float, -- sum of this vendor's OrderItem totals (non-cancelled)
                "commission": float, -- sum of Order.commission_amount attributed to this vendor
                "rate":       float  -- vendor's current commission_rate (for display)
            },
            ...
        ],
        "totals": {
            "orders":     int,
            "revenue":    float,
            "commission": float
        }
    }

    Commission attribution for multi-vendor orders:
        Each order's commission_amount is prorated to vendors by their share of
        that order's total OrderItem revenue. This avoids double-counting while
        giving each vendor a fair slice of the platform cut.

    Orders with commission_amount IS NULL (pre-migration rows not backfilled)
        are excluded from commission sums — they contribute 0 via COALESCE.
    """
    # ── Per-vendor revenue and order counts ──────────────────────────────────
    # For each vendor: distinct non-cancelled orders + sum of their item totals
    vendor_stats_q = db.session.query(
        OrderItem.vendor_id,
        func.count(func.distinct(OrderItem.order_id)).label('orders_count'),
        func.coalesce(func.sum(OrderItem.total_price), 0.0).label('revenue_sum'),
    ).join(Order, Order.id == OrderItem.order_id)\
     .filter(Order.status != 'cancelled')\
     .group_by(OrderItem.vendor_id).all()

    vendor_stats = {
        row.vendor_id: {
            "orders":  row.orders_count,
            "revenue": float(row.revenue_sum),
        }
        for row in vendor_stats_q
    }

    # ── Per-vendor commission attribution ─────────────────────────────────────
    # For every non-cancelled order that has a commission_amount set, we need
    # to split that commission across the vendors who have items in the order,
    # weighted by each vendor's share of the order's total item revenue.
    #
    # Query: for each (order, vendor) pair, fetch:
    #   - the order's commission_amount
    #   - the order's total item revenue (sum over ALL vendors in that order)
    #   - this vendor's item revenue in that order
    vendor_item_totals_q = db.session.query(
        OrderItem.vendor_id,
        OrderItem.order_id,
        func.coalesce(func.sum(OrderItem.total_price), 0.0).label('vendor_subtotal'),
    ).join(Order, Order.id == OrderItem.order_id)\
     .filter(Order.status != 'cancelled', Order.commission_amount != None)\
     .group_by(OrderItem.vendor_id, OrderItem.order_id).all()

    # For each order_id, get the order-level total item revenue and commission_amount
    order_meta_q = db.session.query(
        Order.id,
        Order.commission_amount,
        func.coalesce(func.sum(OrderItem.total_price), 0.0).label('order_item_total'),
    ).join(OrderItem, OrderItem.order_id == Order.id)\
     .filter(Order.status != 'cancelled', Order.commission_amount != None)\
     .group_by(Order.id, Order.commission_amount).all()

    order_meta = {
        row.id: {
            "commission_amount": float(row.commission_amount),
            "item_total":        float(row.order_item_total),
        }
        for row in order_meta_q
    }

    # Accumulate prorated commission per vendor
    vendor_commission: dict = {}   # vendor_id → float
    for row in vendor_item_totals_q:
        meta = order_meta.get(row.order_id)
        if not meta or meta["item_total"] == 0:
            continue
        share = float(row.vendor_subtotal) / meta["item_total"]
        prorated = meta["commission_amount"] * share
        vendor_commission[row.vendor_id] = vendor_commission.get(row.vendor_id, 0.0) + prorated

    # ── Build result rows ─────────────────────────────────────────────────────
    vendors = VendorProfile.query.all()
    result = []
    for v in vendors:
        stats = vendor_stats.get(v.id, {"orders": 0, "revenue": 0.0})
        commission = round(vendor_commission.get(v.id, 0.0), 2)
        result.append({
            "id":         v.id,
            "vendor":     v.shop_name,
            "orders":     stats["orders"],
            "revenue":    round(stats["revenue"], 2),
            "commission": commission,
            "rate":       v.commission_rate,
        })

    result.sort(key=lambda x: x["revenue"], reverse=True)

    totals = {
        "orders":     sum(r["orders"]     for r in result),
        "revenue":    round(sum(r["revenue"]    for r in result), 2),
        "commission": round(sum(r["commission"] for r in result), 2),
    }

    return jsonify({"vendors": result, "totals": totals}), 200
