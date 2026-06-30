from models.user import db
from datetime import datetime
# pyrefly: ignore [missing-import]
from sqlalchemy import func

class Product(db.Model):
    __tablename__ = 'products'

    id            = db.Column(db.Integer, primary_key=True)
    vendor_id     = db.Column(db.Integer, db.ForeignKey('vendor_profiles.id'), nullable=False)
    category_id   = db.Column(db.Integer, db.ForeignKey('categories.id'), nullable=False)
    name          = db.Column(db.String(200), nullable=False)
    slug          = db.Column(db.String(200), unique=True, nullable=False)
    description   = db.Column(db.Text, nullable=True)
    price         = db.Column(db.Float, nullable=False)
    compare_price = db.Column(db.Float, nullable=True)  # original price for discount
    stock         = db.Column(db.Integer, default=0, nullable=False)
    sku           = db.Column(db.String(100), nullable=True, unique=True)
    status        = db.Column(db.String(20), default='active', nullable=False)
    # status: 'active' | 'inactive' | 'deleted'
    is_featured   = db.Column(db.Boolean, default=False)
    created_at    = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at    = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # relationships
    images      = db.relationship('ProductImage', backref='product',
                                   lazy=True, cascade='all, delete-orphan')
    reviews     = db.relationship('Review', backref='product',
                                   lazy=True, cascade='all, delete-orphan')
    order_items = db.relationship('OrderItem', backref='product', lazy=True)

    def avg_rating(self):
        if not self.reviews:
            return 0
        return round(sum(r.rating for r in self.reviews) / len(self.reviews), 1)

    def primary_image(self):
        primary = next((img for img in self.images if img.is_primary), None)
        return primary.image_url if primary else None

    def to_dict(self):
        return {
            "id":            self.id,
            "vendor_id":     self.vendor_id,
            "vendor_name":   self.vendor.shop_name if self.vendor else None,
            "category_id":   self.category_id,
            "category_name": self.category.name if self.category else None,
            "name":          self.name,
            "slug":          self.slug,
            "description":   self.description,
            "price":         self.price,
            "compare_price": self.compare_price,
            "discount_percent": round(((self.compare_price - self.price) /
                                self.compare_price) * 100)
                                if self.compare_price else 0,
            "stock":         self.stock,
            "sku":           self.sku,
            "status":        self.status,
            "is_featured":   self.is_featured,
            "avg_rating":    self.avg_rating(),
            "review_count":  len(self.reviews),
            "images":        [img.to_dict() for img in self.images],
            "primary_image": self.primary_image(),
            "created_at":    self.created_at.isoformat()
        }


class ProductImage(db.Model):
    __tablename__ = 'product_images'

    id           = db.Column(db.Integer, primary_key=True)
    product_id   = db.Column(db.Integer, db.ForeignKey('products.id'), nullable=False)
    image_url    = db.Column(db.String(500), nullable=False)
    is_primary   = db.Column(db.Boolean, default=False)
    display_order= db.Column(db.Integer, default=0)
    created_at   = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        return {
            "id":            self.id,
            "product_id":    self.product_id,
            "image_url":     self.image_url,
            "is_primary":    self.is_primary,
            "display_order": self.display_order
        }