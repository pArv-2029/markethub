# pyrefly: ignore [missing-import]
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'

    id         = db.Column(db.Integer, primary_key=True)
    username   = db.Column(db.String(80), unique=True, nullable=False)
    email      = db.Column(db.String(120), unique=True, nullable=False)
    password   = db.Column(db.String(255), nullable=False)
    role       = db.Column(db.String(20), default='customer', nullable=False)
    # role: 'customer' | 'vendor' | 'admin'
    phone      = db.Column(db.String(15), nullable=True)
    avatar_url = db.Column(db.String(500), nullable=True)
    is_active  = db.Column(db.Boolean, default=True, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # relationships
    vendor_profile = db.relationship('VendorProfile', backref='user', uselist=False)
    orders         = db.relationship('Order', backref='customer', lazy=True)
    reviews        = db.relationship('Review', backref='customer', lazy=True)
    addresses      = db.relationship('Address', backref='user', lazy=True)
    refresh_tokens = db.relationship('RefreshToken', backref='user', lazy=True)

    # ── PASSWORD HELPERS ──────────────────────────────────────────────────────
    def set_password(self, raw_password):
        """Hash raw_password and store it in self.password."""
        self.password = generate_password_hash(raw_password)

    def check_password(self, raw_password):
        """Return True if raw_password matches the stored hash."""
        return check_password_hash(self.password, raw_password)

    def to_dict(self):
        return {
            "id":         self.id,
            "username":   self.username,
            "email":      self.email,
            "role":       self.role,
            "phone":      self.phone,
            "avatar_url": self.avatar_url,
            "is_active":  self.is_active,
            "created_at": self.created_at.isoformat(),
            # include vendor status if vendor
            "vendor_status": self.vendor_profile.status
                if self.vendor_profile else None
        }