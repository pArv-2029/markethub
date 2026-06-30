from models.user import db
from datetime import datetime

class Address(db.Model):
    __tablename__ = 'addresses'

    id         = db.Column(db.Integer, primary_key=True)
    user_id    = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    full_name  = db.Column(db.String(100), nullable=False)
    phone      = db.Column(db.String(15), nullable=False)
    address    = db.Column(db.String(255), nullable=False)
    city       = db.Column(db.String(50), nullable=False)
    state      = db.Column(db.String(50), nullable=False)
    pincode    = db.Column(db.String(10), nullable=False)
    is_default = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id":         self.id,
            "user_id":    self.user_id,
            "full_name":  self.full_name,
            "phone":      self.phone,
            "address":    self.address,
            "city":       self.city,
            "state":      self.state,
            "pincode":    self.pincode,
            "is_default": self.is_default,
            "created_at": self.created_at.isoformat()
        }