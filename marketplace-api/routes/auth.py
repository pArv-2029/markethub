# ─────────────────────────────────────────────────────────────────────────────
# marketplace-api/routes/auth.py
#
# Blueprint: auth  (url_prefix='/auth')
#
# Endpoints:
#   POST /auth/register  — create a new user account
#   POST /auth/login     — authenticate and receive tokens
#   POST /auth/refresh   — exchange a refresh token for a new access token
#   POST /auth/logout    — (stateless) signal logout from the client
#   PUT  /auth/me        — update current user's profile (JWT required)
#
# Token strategy:
#   Access token  — short-lived (50 min, set in Config)
#   Refresh token — long-lived (7 days, set in Config)
#   No server-side blacklist yet; logout is handled client-side by discarding
#   the tokens.  A blacklist can be added later with flask_jwt_extended's
#   token_in_blocklist_loader.
# ─────────────────────────────────────────────────────────────────────────────

from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    jwt_required,
    get_jwt_identity,
)
from models.user import db, User
from models.vendor import VendorProfile

# Register this Blueprint with url_prefix='/auth' in app.py
auth = Blueprint('auth', __name__, url_prefix='/auth')


# ── HELPERS ───────────────────────────────────────────────────────────────────

def _token_response(user):
    """
    Build the standard token payload returned by both /register and /login.

    The frontend (src/api/auth.js) expects:
        {
            user:          { id, username, email, role, vendor_status, ... },
            access_token:  "<jwt>",
            refresh_token: "<jwt>"
        }

    We use the user's id (as a string) as the JWT identity so that
    get_jwt_identity() always returns a predictable, serialisable value.
    """
    identity = str(user.id)
    return jsonify({
        "user":          user.to_dict(),
        "access_token":  create_access_token(identity=identity),
        "refresh_token": create_refresh_token(identity=identity),
    })


# ── POST /auth/register ───────────────────────────────────────────────────────

@auth.route('/register', methods=['POST'])
def register():
    """
    Create a new user account.

    Request body (JSON):
        username  str  required
        email     str  required
        password  str  required
        role      str  optional — 'customer' (default) | 'vendor'
                        Note: 'admin' cannot be self-registered.

    Responses:
        201  { user, access_token, refresh_token }
        400  { error: "..." }   — missing fields or duplicate email/username
    """
    data = request.get_json(silent=True) or {}

    # ── Validate required fields ───────────────────────────────────────────────
    missing = [f for f in ('username', 'email', 'password') if not data.get(f)]
    if missing:
        return jsonify({"error": f"Missing required fields: {', '.join(missing)}"}), 400

    username = data['username'].strip()
    email    = data['email'].strip().lower()
    password = data['password']
    # Prevent self-registration as admin
    role     = data.get('role', 'customer')
    if role not in ('customer', 'vendor'):
        role = 'customer'

    # ── Check for duplicates ───────────────────────────────────────────────────
    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 400

    if User.query.filter_by(username=username).first():
        return jsonify({"error": "This username is already taken."}), 400

    # ── Create and persist the user ────────────────────────────────────────────
    user = User(username=username, email=email, role=role)
    user.set_password(password)   # hashes with werkzeug pbkdf2

    db.session.add(user)
    db.session.commit()   # commit first so user.id is populated

    # ── Auto-create a pending vendor profile for vendor registrations ──────────
    # Without this row, _require_vendor() returns vendor=None and every
    # /vendor/* endpoint returns 403 immediately after registration.
    # status='pending' puts the vendor in the admin approval queue —
    # they cannot access vendor routes until an admin sets status='approved'.
    if role == 'vendor':
        profile = VendorProfile(
            user_id=user.id,
            shop_name=f"{username}'s Shop",   # placeholder — editable in profile
            shop_description='',
            category='General',
            status='pending',
        )
        db.session.add(profile)
        db.session.commit()

    return _token_response(user), 201


# ── POST /auth/login ──────────────────────────────────────────────────────────

@auth.route('/login', methods=['POST'])
def login():
    """
    Authenticate a user with email + password.

    Request body (JSON):
        email     str  required
        password  str  required

    Responses:
        200  { user, access_token, refresh_token }
        400  { error: "..." }   — missing fields
        401  { error: "..." }   — invalid credentials or inactive account
    """
    data = request.get_json(silent=True) or {}

    email    = (data.get('email') or '').strip().lower()
    password = data.get('password') or ''

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    # Look up the user — we use a generic message to avoid user enumeration
    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401

    if not user.is_active:
        return jsonify({"error": "This account has been deactivated."}), 401

    return _token_response(user), 200


# ── POST /auth/refresh ────────────────────────────────────────────────────────

@auth.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)   # requires the refresh token in Authorization header
def refresh():
    """
    Issue a new access token using a valid refresh token.

    The client should send:
        Authorization: Bearer <refresh_token>

    Responses:
        200  { access_token: "<new_jwt>" }
        401  — missing or invalid refresh token (handled by flask_jwt_extended)
    """
    identity = get_jwt_identity()   # user id string
    new_access_token = create_access_token(identity=identity)
    return jsonify({"access_token": new_access_token}), 200


# ── POST /auth/logout ─────────────────────────────────────────────────────────

@auth.route('/logout', methods=['POST'])
@jwt_required()   # requires a valid access token
def logout():
    """
    Signal a logout.  Stateless for now — the client discards both tokens.
    A server-side blacklist (flask_jwt_extended's blocklist) can be added
    later without changing this endpoint's contract.

    Responses:
        200  { message: "Logged out successfully." }
        401  — missing or expired access token (handled by flask_jwt_extended)
    """
    return jsonify({"message": "Logged out successfully."}), 200


# ── PUT /auth/me ──────────────────────────────────────────────────────────────

@auth.route('/me', methods=['PUT'])
@jwt_required()
def update_profile():
    """
    Update the current user's profile.

    Allowed fields (all optional — only sent fields are updated):
        username   str   must be unique; 2–80 chars
        phone      str   up to 15 chars; pass null/empty string to clear
        avatar_url str   URL string; pass null/empty string to clear

    Explicitly NOT allowed through this endpoint (need separate flows):
        email     — requires re-verification
        password  — requires current-password confirmation

    Request body (JSON):
        { "username": "newname", "phone": "9876543210", "avatar_url": "..." }

    Responses:
        200  { user: user.to_dict() }   — updated user object
        400  { error: "..." }           — validation error
        401  — missing / expired token (handled by flask_jwt_extended)
        404  — user not found (should never happen with a valid token)
    """
    user_id = int(get_jwt_identity())
    user    = User.query.get(user_id)

    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}

    # ── Reject attempts to change protected fields ────────────────────────────
    if "email" in data:
        return jsonify({
            "error": "Email cannot be changed through this endpoint. "
                     "Use the dedicated email-change flow."
        }), 400

    if "password" in data:
        return jsonify({
            "error": "Password cannot be changed through this endpoint. "
                     "Use the dedicated password-change flow."
        }), 400

    # ── username ──────────────────────────────────────────────────────────────
    if "username" in data:
        new_username = (data["username"] or "").strip()
        if len(new_username) < 2:
            return jsonify({"error": "Username must be at least 2 characters."}), 400
        if len(new_username) > 80:
            return jsonify({"error": "Username must be 80 characters or fewer."}), 400
        # Check uniqueness only if value is actually changing
        if new_username != user.username:
            existing = User.query.filter_by(username=new_username).first()
            if existing:
                return jsonify({"error": "This username is already taken."}), 400
        user.username = new_username

    # ── phone ─────────────────────────────────────────────────────────────────
    if "phone" in data:
        phone_val = (data["phone"] or "").strip()
        if phone_val and len(phone_val) > 15:
            return jsonify({"error": "Phone number must be 15 characters or fewer."}), 400
        user.phone = phone_val or None   # store None when cleared

    # ── avatar_url ────────────────────────────────────────────────────────────
    if "avatar_url" in data:
        url_val = (data["avatar_url"] or "").strip()
        user.avatar_url = url_val or None

    db.session.commit()

    return jsonify({"user": user.to_dict()}), 200