from models.user import db
from datetime import datetime

class Review(db.Model):
    __tablename__ = 'reviews'

    id          = db.Column(db.Integer, primary_key=True)
    product_id  = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    customer_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    rating      = db.Column(db.Integer, nullable=False)  # 1-5
    comment     = db.Column(db.Text, nullable=True)
    created_at  = db.Column(db.DateTime, default=datetime.utcnow)

    # one review per customer per product
    __table_args__ = (
        db.UniqueConstraint('product_id', 'customer_id', name='unique_review'),
    )

    def to_dict(self):
        return {
            "id":           self.id,
            "product_id":   self.product_id,
            "customer_id":  self.customer_id,
            "username":     self.customer.username if self.customer else None,
            "rating":       self.rating,
            "comment":      self.comment,
            "created_at":   self.created_at.isoformat()
        }