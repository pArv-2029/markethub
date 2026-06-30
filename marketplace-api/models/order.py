from models.user import db
from datetime import datetime

class Order(db.Model):
    __tablename__ = 'orders'

    id               = db.Column(db.Integer, primary_key=True)
    customer_id      = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    status           = db.Column(db.String(20), default='pending', nullable=False)
    # status: 'pending'|'processing'|'shipped'|'delivered'|'cancelled'
    total_amount      = db.Column(db.Float, nullable=False)
    # commission_amount: platform cut locked at order placement time.
    # Calculated as total_amount * (vendor.commission_rate / 100).
    # Null on orders placed before this feature was added (migration backfills them).
    commission_amount = db.Column(db.Float, nullable=True, default=None)
    # shipping details (snapshot at time of order)
    shipping_name    = db.Column(db.String(100), nullable=False)
    shipping_phone   = db.Column(db.String(15), nullable=False)
    shipping_address = db.Column(db.String(255), nullable=False)
    shipping_city    = db.Column(db.String(50), nullable=False)
    shipping_state   = db.Column(db.String(50), nullable=False)
    shipping_pincode = db.Column(db.String(10), nullable=False)
    payment_method   = db.Column(db.String(20), default='cod', nullable=False)
    payment_status   = db.Column(db.String(20), default='pending', nullable=False)
    created_at       = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at       = db.Column(db.DateTime, default=datetime.utcnow,
                                  onupdate=datetime.utcnow)

    # relationships
    items = db.relationship('OrderItem', backref='order',
                             lazy=True, cascade='all, delete-orphan')

    def to_dict(self):
        return {
            "id":                self.id,
            "customer_id":       self.customer_id,
            "status":            self.status,
            "total_amount":      self.total_amount,
            "commission_amount": self.commission_amount,
            "shipping_name":     self.shipping_name,
            "shipping_phone":    self.shipping_phone,
            "shipping_address":  self.shipping_address,
            "shipping_city":     self.shipping_city,
            "shipping_state":    self.shipping_state,
            "shipping_pincode":  self.shipping_pincode,
            "payment_method":    self.payment_method,
            "payment_status":    self.payment_status,
            "items":             [item.to_dict() for item in self.items],
            "created_at":        self.created_at.isoformat()
        }


class OrderItem(db.Model):
    __tablename__ = 'order_items'

    id          = db.Column(db.Integer, primary_key=True)
    order_id    = db.Column(db.Integer, db.ForeignKey('orders.id'), nullable=False)
    product_id  = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    vendor_id   = db.Column(db.Integer, db.ForeignKey('vendor_profiles.id'), nullable=False)
    quantity    = db.Column(db.Integer, nullable=False)
    unit_price  = db.Column(db.Float, nullable=False)  # price at time of order
    total_price = db.Column(db.Float, nullable=False)

    def to_dict(self):
        return {
            "id":          self.id,
            "order_id":    self.order_id,
            "product_id":  self.product_id,
            "product_name": self.product.name if self.product else None,
            "product_image": self.product.primary_image() if self.product else None,
            "vendor_id":   self.vendor_id,
            "quantity":    self.quantity,
            "unit_price":  self.unit_price,
            "total_price": self.total_price
        }