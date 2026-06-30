import sys
from app import create_app
from models.user import db, User
from models.vendor import VendorProfile
from models.category import Category
from models.product import Product, ProductImage

app = create_app()

with app.app_context():
    print("Starting database seed...")
    
    # 1. Create Categories
    categories_data = [
        {"name": "Electronics", "slug": "electronics", "description": "Gadgets and tech"},
        {"name": "Fashion", "slug": "fashion", "description": "Clothing and accessories"},
        {"name": "Home & Living", "slug": "home-living", "description": "Furniture and decor"}
    ]
    
    for c_data in categories_data:
        cat = Category.query.filter_by(slug=c_data["slug"]).first()
        if not cat:
            cat = Category(**c_data)
            db.session.add(cat)
            
    db.session.commit()
    print("Categories seeded.")

    # 2. Create Vendor User + Profile
    vendor_email = "vendor@markethub.test"
    user = User.query.filter_by(email=vendor_email).first()
    if not user:
        user = User(
            username="testvendor",
            email=vendor_email,
            role="vendor",
            is_active=True
        )
        user.set_password("password123")
        db.session.add(user)
        db.session.commit()
        
        vendor_profile = VendorProfile(
            user_id=user.id,
            shop_name="Tech & Style Hub",
            shop_description="Your one-stop shop for everything awesome.",
            category="General",
            status="approved"
        )
        db.session.add(vendor_profile)
        db.session.commit()
        print("Vendor created.")
    else:
        print("Vendor already exists.")
        
    vendor_profile = VendorProfile.query.filter_by(user_id=user.id).first()

    # 3. Create Products
    products_data = [
        {
            "name": "Wireless Noise-Canceling Headphones",
            "description": "Premium over-ear headphones with active noise cancellation and 30-hour battery life.",
            "price": 14999.00,
            "compare_price": 19999.00,
            "stock": 50,
            "status": "active",
            "cat_slug": "electronics",
            "images": ["https://picsum.photos/seed/headphones1/400", "https://picsum.photos/seed/headphones2/400"]
        },
        {
            "name": "Smartphone Pro Max 256GB",
            "description": "Latest flagship smartphone with 120Hz display and advanced camera system.",
            "price": 89999.00,
            "compare_price": 95000.00,
            "stock": 20,
            "status": "active",
            "cat_slug": "electronics",
            "images": ["https://picsum.photos/seed/phone1/400"]
        },
        {
            "name": "Mechanical Gaming Keyboard",
            "description": "RGB backlit mechanical keyboard with tactile switches.",
            "price": 4500.00,
            "compare_price": 6000.00,
            "stock": 100,
            "status": "active",
            "cat_slug": "electronics",
            "images": ["https://picsum.photos/seed/keyboard/400"]
        },
        {
            "name": "Men's Classic Leather Jacket",
            "description": "Genuine leather motorcycle jacket with vintage styling.",
            "price": 5999.00,
            "compare_price": 8999.00,
            "stock": 15,
            "status": "active",
            "cat_slug": "fashion",
            "images": ["https://picsum.photos/seed/jacket1/400", "https://picsum.photos/seed/jacket2/400"]
        },
        {
            "name": "Women's Summer Floral Dress",
            "description": "Lightweight and breathable dress perfect for summer days.",
            "price": 1299.00,
            "compare_price": 1999.00,
            "stock": 80,
            "status": "active",
            "cat_slug": "fashion",
            "images": ["https://picsum.photos/seed/dress/400"]
        },
        {
            "name": "Running Shoes - Ultra Boost",
            "description": "High-performance running shoes with maximum cushioning.",
            "price": 8500.00,
            "compare_price": 10000.00,
            "stock": 40,
            "status": "active",
            "cat_slug": "fashion",
            "images": ["https://picsum.photos/seed/shoes/400"]
        },
        {
            "name": "Ergonomic Office Chair",
            "description": "Comfortable mesh chair with lumbar support and adjustable armrests.",
            "price": 12500.00,
            "compare_price": 15000.00,
            "stock": 25,
            "status": "active",
            "cat_slug": "home-living",
            "images": ["https://picsum.photos/seed/chair1/400", "https://picsum.photos/seed/chair2/400"]
        },
        {
            "name": "Minimalist Coffee Table",
            "description": "Modern wooden coffee table with hairpin legs.",
            "price": 3500.00,
            "compare_price": 5000.00,
            "stock": 30,
            "status": "active",
            "cat_slug": "home-living",
            "images": ["https://picsum.photos/seed/table/400"]
        }
    ]

    for p_data in products_data:
        # Check if product exists by name to avoid duplicates
        existing = Product.query.filter_by(name=p_data["name"]).first()
        if not existing:
            import re
            base_slug = re.sub(r'[^a-z0-9]+', '-', p_data["name"].lower()).strip('-')
            
            cat = Category.query.filter_by(slug=p_data["cat_slug"]).first()
            prod = Product(
                vendor_id=vendor_profile.id,
                category_id=cat.id if cat else None,
                name=p_data["name"],
                slug=base_slug,
                description=p_data["description"],
                price=p_data["price"],
                compare_price=p_data["compare_price"],
                stock=p_data["stock"],
                status=p_data["status"]
            )
            db.session.add(prod)
            db.session.commit() # commit to get product ID
            
            # Add images
            for idx, img_url in enumerate(p_data["images"]):
                img = ProductImage(
                    product_id=prod.id,
                    image_url=img_url,
                    is_primary=(idx == 0)
                )
                db.session.add(img)
            
            db.session.commit()

    print("Products seeded.")
    
    print("--- ROW COUNTS ---")
    print(f"Categories: {Category.query.count()}")
    print(f"Users: {User.query.count()}")
    print(f"VendorProfiles: {VendorProfile.query.count()}")
    print(f"Products: {Product.query.count()}")
    print(f"ProductImages: {ProductImage.query.count()}")
