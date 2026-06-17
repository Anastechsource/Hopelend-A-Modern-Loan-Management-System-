from app import app, db
from models import User
from werkzeug.security import generate_password_hash

def create_test_users():
    """Create admin and loan officer test accounts"""
    with app.app_context():
        users_to_create = [
            {
                'email': 'admin@hopelend.com',
                'password': 'admin123',
                'role': 'admin',
                'first_name': 'System',
                'last_name': 'Admin',
                'phone': '0000000000'
            },
            {
                'email': 'officer@hopelend.com',
                'password': 'officer123',
                'role': 'loan_officer',
                'first_name': 'John',
                'last_name': 'Officer',
                'phone': '1111111111'
            }
        ]
        
        print("=" * 60)
        print("HopeLend - Creating Test Accounts")
        print("=" * 60)
        
        for user_data in users_to_create:
            email = user_data['email']
            
            # Check if exists
            existing_user = User.query.filter_by(email=email).first()
            if existing_user:
                print(f"\n✓ {user_data['role'].upper()} user already exists: {email}")
                continue
            
            # Create new user
            hashed_password = generate_password_hash(user_data['password'])
            
            new_user = User(
                email=email,
                password_hash=hashed_password,
                role=user_data['role'],
                first_name=user_data['first_name'],
                last_name=user_data['last_name'],
                phone=user_data['phone']
            )
            
            db.session.add(new_user)
            db.session.commit()
            
            print(f"\n✓ {user_data['role'].upper()} created successfully!")
            print(f"  Email: {email}")
            print(f"  Password: {user_data['password']}")
            print(f"  Name: {user_data['first_name']} {user_data['last_name']}")
        
        print("\n" + "=" * 60)
        print("Setup Complete! You can now log in with these credentials.")
        print("=" * 60)

if __name__ == "__main__":
    create_test_users()
