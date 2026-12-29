
from getpass import getpass

from sqlalchemy.exc import IntegrityError

from app.database.connection import SessionLocal
from app.models.user import User
from app.core.security import hash_password


def create_admin():
    print("\n=== StockPilot Admin Setup ===\n")

    name = input("Enter admin name: ").strip()
    email = input("Enter admin email: ").strip().lower()

    if not name or not email:
        print("Name and email cannot be empty.")
        return

    password = getpass("Enter admin password: ")
    confirm_password = getpass("Confirm admin password: ")

    if len(password) < 8:
        print("Password must contain at least 8 characters.")
        return

    if password != confirm_password:
        print("Passwords do not match.")
        return

    db = SessionLocal()

    try:
        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            print("A user with this email already exists.")
            print("No changes were made.")
            return

        admin = User(
            name=name,
            email=email,
            hashed_password=hash_password(password),
            role="ADMIN",
            is_active=True
        )

        db.add(admin)
        db.commit()

        print("\nAdmin account created successfully!")
        print(f"Admin ID: {admin.id}")
        print(f"Admin email: {admin.email}")
        print(f"Role: {admin.role}")

    except IntegrityError:
        db.rollback()
        print("Could not create admin. Email may already exist.")

    except Exception as error:
        db.rollback()
        print(f"Error creating admin: {error}")

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
