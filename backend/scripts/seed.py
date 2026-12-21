"""Idempotent initial admin & sample jewellery catalog seed script.

Reads admin credentials exclusively from environment variables (or .env):
  SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD
"""
import os
import sys
from decimal import Decimal
from pathlib import Path

from dotenv import load_dotenv

BACKEND_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_ROOT))
load_dotenv(BACKEND_ROOT / ".env")

from app.core.database import SessionLocal  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models.category import Category  # noqa: E402
from app.models.inventory import Inventory  # noqa: E402
from app.models.product import Product  # noqa: E402
from app.models.product_image import ProductImage  # noqa: E402
from app.models.product_variant import ProductVariant  # noqa: E402
from app.models.user import User  # noqa: E402


SAMPLE_CATEGORIES = [
    ("Rings", "rings", "Solitaire diamonds, cocktail emeralds, and eternity bands."),
    ("Necklaces", "necklaces", "Graduated diamond rivières and heritage polki chokers."),
    ("Earrings", "earrings", "Sculptural pear drops and lustrous South Sea pearl huggies."),
    ("Bracelets", "bracelets", "Architectural pavé cuffs and classic diamond tennis bracelets."),
    ("Pendants", "pendants", "Sunburst medallions and floating solitaire pendants."),
]

SAMPLE_PRODUCTS = [
    {
        "name": "Aurelia Oval Solitaire Ring",
        "slug": "aurelia-oval-solitaire-ring",
        "short_description": "1.20 ct radiant oval diamond in 18K champagne gold.",
        "description": "Hand-forged four-claw cathedral gallery in warm 18K champagne gold designed for effortless light return.",
        "sku": "AUR-RNG-001",
        "category_slug": "rings",
        "price": Decimal("245000.00"),
        "discount_price": Decimal("229000.00"),
        "metal_type": "Champagne Gold",
        "purity": "18K",
        "weight": Decimal("4.850"),
        "stock_quantity": 8,
        "is_featured": True,
        "is_best_seller": True,
        "is_new_arrival": False,
        "image_url": "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=80",
        "variants": [("Ring Size", "12", Decimal("0.00"), 4), ("Ring Size", "14", Decimal("0.00"), 4)],
    },
    {
        "name": "Lumière Graduated Diamond Rivière",
        "slug": "lumiere-graduated-diamond-riviere",
        "short_description": "7.40 ct graduated round diamonds in articulated 18K collets.",
        "description": "Over seventy individually calibrated collets articulate seamlessly along the collarbone.",
        "sku": "AUR-NCK-001",
        "category_slug": "necklaces",
        "price": Decimal("685000.00"),
        "discount_price": None,
        "metal_type": "Champagne Gold",
        "purity": "18K",
        "weight": Decimal("24.400"),
        "stock_quantity": 4,
        "is_featured": True,
        "is_best_seller": False,
        "is_new_arrival": True,
        "image_url": "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=80",
        "variants": [("Length", "16 inch", Decimal("0.00"), 4)],
    },
    {
        "name": "Celeste Pear Diamond Drop Earrings",
        "slug": "celeste-pear-diamond-drops",
        "short_description": "Matched pear and marquise-cut diamond drops.",
        "description": "Sculptural teardrops engineered to catch soft movement with balanced evening comfort.",
        "sku": "AUR-EAR-001",
        "category_slug": "earrings",
        "price": Decimal("164000.00"),
        "discount_price": Decimal("152000.00"),
        "metal_type": "Champagne Gold",
        "purity": "18K",
        "weight": Decimal("6.100"),
        "stock_quantity": 10,
        "is_featured": True,
        "is_best_seller": True,
        "is_new_arrival": False,
        "image_url": "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=80",
        "variants": [("Finish", "18K Champagne", Decimal("0.00"), 10)],
    },
    {
        "name": "Veda Classic Diamond Tennis Bracelet",
        "slug": "veda-diamond-tennis-bracelet",
        "short_description": "4.50 ct round-brilliant diamonds in 18K yellow gold.",
        "description": "Sixty-two matched EF-VS brilliant diamonds set in warm gold with double safety clasp.",
        "sku": "AUR-BRC-001",
        "category_slug": "bracelets",
        "price": Decimal("395000.00"),
        "discount_price": None,
        "metal_type": "Yellow Gold",
        "purity": "18K",
        "weight": Decimal("13.200"),
        "stock_quantity": 6,
        "is_featured": False,
        "is_best_seller": True,
        "is_new_arrival": True,
        "image_url": "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=80",
        "variants": [("Length", "6.5 inch", Decimal("0.00"), 3), ("Length", "7.0 inch", Decimal("5000.00"), 3)],
    },
    {
        "name": "Surya Sunburst 22K Gold Medallion",
        "slug": "surya-sunburst-gold-medallion",
        "short_description": "22K brushed heritage gold medallion with center solitaire.",
        "description": "Hand-engraved radial rays framing a flush-set solitaire diamond on an 18-inch chain.",
        "sku": "AUR-PND-001",
        "category_slug": "pendants",
        "price": Decimal("68000.00"),
        "discount_price": Decimal("64000.00"),
        "metal_type": "Heritage Gold",
        "purity": "22K",
        "weight": Decimal("7.600"),
        "stock_quantity": 12,
        "is_featured": True,
        "is_best_seller": False,
        "is_new_arrival": True,
        "image_url": "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=80",
        "variants": [("Chain", "18 inch", Decimal("0.00"), 12)],
    },
]


def run_seed() -> None:
    admin_email = os.getenv("SEED_ADMIN_EMAIL")
    admin_password = os.getenv("SEED_ADMIN_PASSWORD")
    admin_name = os.getenv("SEED_ADMIN_NAME", "Store Administrator")

    db = SessionLocal()
    try:
        # 1. Initial Admin (only created when env credentials are provided)
        if admin_email and admin_password:
            existing_admin = db.query(User).filter(User.email == admin_email.strip().lower()).first()
            if not existing_admin:
                db.add(
                    User(
                        full_name=admin_name,
                        email=admin_email.strip().lower(),
                        password_hash=hash_password(admin_password),
                        role="ADMIN",
                        is_active=True,
                    )
                )
                print(f"Created initial ADMIN user: {admin_email}")
            else:
                print(f"Admin user already exists: {admin_email}")
        else:
            print("SEED_ADMIN_EMAIL/SEED_ADMIN_PASSWORD not set; skipping admin creation.")

        # 2. Categories
        cat_map: dict[str, Category] = {}
        for name, slug, desc in SAMPLE_CATEGORIES:
            cat = db.query(Category).filter(Category.slug == slug).first()
            if not cat:
                cat = Category(name=name, slug=slug, description=desc, is_active=True)
                db.add(cat)
                db.flush()
            cat_map[slug] = cat

        # 3. Sample Jewellery Products
        for item in SAMPLE_PRODUCTS:
            if db.query(Product).filter(Product.sku == item["sku"]).first():
                continue
            prod = Product(
                name=item["name"],
                slug=item["slug"],
                short_description=item["short_description"],
                description=item["description"],
                sku=item["sku"],
                category_id=cat_map[item["category_slug"]].id,
                price=item["price"],
                discount_price=item["discount_price"],
                metal_type=item["metal_type"],
                purity=item["purity"],
                weight=item["weight"],
                stock_quantity=item["stock_quantity"],
                is_featured=item["is_featured"],
                is_best_seller=item["is_best_seller"],
                is_new_arrival=item["is_new_arrival"],
                is_active=True,
            )
            db.add(prod)
            db.flush()

            db.add(ProductImage(product_id=prod.id, image_url=item["image_url"], is_primary=True, display_order=0))
            for v_name, v_val, add_price, v_qty in item["variants"]:
                db.add(
                    ProductVariant(
                        product_id=prod.id,
                        variant_name=v_name,
                        variant_value=v_val,
                        additional_price=add_price,
                        stock_quantity=v_qty,
                    )
                )
            db.add(
                Inventory(
                    product_id=prod.id,
                    quantity=prod.stock_quantity,
                    movement_type="INITIAL_SEED",
                    reference="Initial catalog seed",
                )
            )
            print(f"Seeded product: {prod.name} ({prod.sku})")

        db.commit()
        print("Database seed completed successfully.")
    finally:
        db.close()


if __name__ == "__main__":
    run_seed()
