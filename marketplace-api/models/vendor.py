# pyrefly: ignore [missing-import]
from .user import db
from datetime import datetime

class VendorProfile(db.Model):
    __tablename__ = 'vendor_profiles'

    id                  = db.Column(db.Integer, primary_key=True)
    user_id             = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True)
    shop_name           = db.Column(db.String(100), nullable=False)
    shop_description    = db.Column(db.Text, nullable=True)
    category            = db.Column(db.String(50), nullable=True)
    status              = db.Column(db.String(20), default='pending', nullable=False)
    # status: 'pending' | 'approved' | 'rejected'
    rejection_reason    = db.Column(db.Text, nullable=True)
    commission_rate     = db.Column(db.Float, default=10.0, nullable=False)
    # bank details
    bank_account_holder = db.Column(db.String(100), nullable=True)
    bank_name           = db.Column(db.String(100), nullable=True)
    bank_account_number = db.Column(db.String(50), nullable=True)
    bank_ifsc           = db.Column(db.String(20), nullable=True)
    created_at          = db.Column(db.DateTime, default=datetime.utcnow)

    # relationships
    products = db.relationship('Product', backref='vendor', lazy=True)

    def to_dict(self):
        return {
            "id":               self.id,
            "user_id":          self.user_id,
            "shop_name":        self.shop_name,
            "shop_description": self.shop_description,
            "category":         self.category,
            "status":           self.status,
            "rejection_reason": self.rejection_reason,
            "commission_rate":  self.commission_rate,
            "created_at":       self.created_at.isoformat()
        }