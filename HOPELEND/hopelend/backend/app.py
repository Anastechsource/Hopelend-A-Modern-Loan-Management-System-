from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from werkzeug.security import generate_password_hash, check_password_hash
from werkzeug.utils import secure_filename
from database import db, init_db
from models import User
import os
import uuid
import datetime
import random

app = Flask(__name__, static_folder='../frontend', static_url_path='/')
CORS(app)  # Enable CORS for all routes

@app.route('/')
def index():
    return app.send_static_file('index.html')

# Database configuration
db_path = os.path.join(os.path.dirname(__file__), 'los.db')
app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{db_path}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

import tempfile

# File upload configuration
# Use system temp directory to prevent ANY file watcher (Flask or Live Server) from triggering a reload
UPLOAD_FOLDER = os.path.join(tempfile.gettempdir(), 'hopelend_uploads')
ALLOWED_EXTENSIONS = {'pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png'}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB

# Ensure upload directory exists
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

db.init_app(app)

# Initialize database
init_db(app)

@app.route('/api/register', methods=['POST'])
def register():
    data = request.get_json()
    
    email = data.get('email')
    password = data.get('password')
    first_name = data.get('firstName')
    last_name = data.get('lastName')
    phone = data.get('phone')
    role = data.get('role', 'customer')

    if not email or not password or not first_name or not last_name:
        return jsonify({'success': False, 'message': 'Missing user data'}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({'success': False, 'message': 'Email already registered'}), 400

    hashed_password = generate_password_hash(password)
    
    new_user = User(
        email=email,
        password_hash=hashed_password,
        role=role,
        first_name=first_name,
        last_name=last_name,
        phone=phone,
        credit_score=random.randint(600, 850) # Simulate credit score
    )

    db.session.add(new_user)
    db.session.commit()

    return jsonify({
        'success': True,
        'user': new_user.to_dict()
    })

@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json()
    
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({'success': False, 'message': 'Missing email or password'}), 400

    user = User.query.filter_by(email=email).first()

    if user and check_password_hash(user.password_hash, password):
        return jsonify({
            'success': True,
            'user': user.to_dict(),
            'token': 'mock-token-for-now' # In a real app, use JWT
        })

    return jsonify({'success': False, 'message': 'Invalid email or password'}), 401

@app.route('/api/users', methods=['GET'])
def get_users():
    # Helper endpoint to verify users are created (remove in production or secure it)
    users = User.query.all()
    return jsonify([user.to_dict() for user in users])

from models import Loan, Payment, Notification
import payment_utils

@app.route('/api/loans', methods=['GET', 'POST'])
def handle_loans():
    if request.method == 'POST':
        data = request.get_json()
        # Get user for the name
        user = User.query.get(data['customerId'])
        fullname = f"{user.first_name} {user.last_name}" if user else "Unknown"

        new_loan = Loan(
            user_id=data['customerId'],
            customer_name=fullname,
            amount=data['amount'],
            loan_type=data['loanType'],
            term_months=data['termMonths'],
            purpose=data.get('purpose', ''),
            interest_rate=data.get('interestRate', 10.0)
        )
        
        # Calculate EMI and total amount
        new_loan.monthly_payment = payment_utils.calculate_emi(
            new_loan.amount, 
            new_loan.interest_rate, 
            new_loan.term_months
        )
        new_loan.total_amount = payment_utils.calculate_total_payment(
            new_loan.amount, 
            new_loan.interest_rate, 
            new_loan.term_months
        )
        db.session.add(new_loan)
        
        # Create notification for admins
        admin_users = User.query.filter_by(role='admin').all()
        for admin in admin_users:
            notif = Notification(
                user_id=admin.id,
                title="New Loan Application",
                message=f"{fullname} has applied for a {data['loanType']} of {data['amount']}.",
                type='info'
            )
            db.session.add(notif)
            
        # Create notification for user
        user_notif = Notification(
            user_id=data['customerId'],
            title="Application Received",
            message=f"Your {data['loanType']} application for {data['amount']} has been received and is under review.",
            type='success'
        )
        db.session.add(user_notif)

        db.session.commit()
        return jsonify({'success': True, 'data': new_loan.to_dict()})
    
    # GET with optional filters
    user_id = request.args.get('userId', type=int)
    status = request.args.get('status')
    
    query = Loan.query
    
    if user_id:
        query = query.filter_by(user_id=user_id)
    if status:
        query = query.filter_by(status=status)
    
    loans = query.order_by(Loan.created_at.desc()).all()
    return jsonify({'success': True, 'data': [l.to_dict() for l in loans]})

@app.route('/api/loans/<int:loan_id>', methods=['GET'])
def get_loan(loan_id):
    """Get a specific loan by ID"""
    loan = Loan.query.get(loan_id)
    if not loan:
        return jsonify({'success': False, 'message': 'Loan not found'}), 404
    
    return jsonify({'success': True, 'data': loan.to_dict()})

@app.route('/api/loans/<int:loan_id>/status', methods=['PUT'])
def update_loan_status(loan_id):
    """Update loan status (approve/reject/etc)"""
    data = request.get_json()
    
    loan = Loan.query.get(loan_id)
    if not loan:
        return jsonify({'success': False, 'message': 'Loan not found'}), 404
    
    new_status = data.get('status')
    notes = data.get('notes', '')
    
    if new_status not in ['pending', 'under_review', 'approved', 'rejected', 'disbursed']:
        return jsonify({'success': False, 'message': 'Invalid status'}), 400
    
    if new_status == 'approved':
        # Check if all documents for this loan are verified
        print(f"DEBUG: Attempting to approve loan {loan_id}")
        documents = Document.query.filter_by(loan_id=loan_id).all()
        print(f"DEBUG: Found {len(documents)} documents")
        
        if not documents:
            print("DEBUG: No documents found")
            return jsonify({'success': False, 'message': 'Cannot approve: No documents uploaded'}), 400

        verified_count = sum(1 for doc in documents if doc.is_verified)
        print(f"DEBUG: Verified count: {verified_count}/{len(documents)}")
        
        if verified_count < len(documents):
            print("DEBUG: Not all documents verified")
            return jsonify({'success': False, 'message': f'Cannot approve: {len(documents) - verified_count} documents still pending verification'}), 400
             
    loan.status = new_status
    print(f"DEBUG: Status updated to {new_status}")
    
    # Create notification for user
    status_label = new_status.replace('_', ' ').capitalize()
    notif_type = 'success' if new_status in ['approved', 'disbursed'] else ('danger' if new_status == 'rejected' else 'info')
    
    notif = Notification(
        user_id=loan.user_id,
        title="Loan Status Updated",
        message=f"Your loan application #{loan.id} status has been updated to: {status_label}.",
        type=notif_type
    )
    db.session.add(notif)
    
    db.session.commit()
    
    return jsonify({'success': True, 'data': loan.to_dict()})

@app.route('/api/statistics', methods=['GET'])
def get_statistics():
    total_loans = Loan.query.count()
    loans = Loan.query.all()
    
    approved_loans = sum(1 for l in loans if l.status == 'approved' or l.status == 'disbursed')
    pending_loans = sum(1 for l in loans if l.status == 'pending' or l.status == 'under_review')
    rejected_loans = sum(1 for l in loans if l.status == 'rejected')
    total_disbursed = sum(l.amount for l in loans if l.status == 'disbursed')
    total_customers = User.query.filter_by(role='customer').count()
    
    approval_rate = (approved_loans / total_loans * 100) if total_loans > 0 else 0
    
    return jsonify({
        'success': True,
        'data': {
            'totalLoans': total_loans,
            'approvedLoans': approved_loans,
            'pendingLoans': pending_loans,
            'rejectedLoans': rejected_loans,
            'totalDisbursed': total_disbursed,
            'totalCustomers': total_customers,
            'approvalRate': round(approval_rate, 1)
        }
    })

# Document Management Endpoints
from models import Document

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/api/documents', methods=['GET', 'POST'])
def handle_documents():
    if request.method == 'POST':
        # Check if file is present
        if 'file' not in request.files:
            return jsonify({'success': False, 'message': 'No file provided'}), 400
        
        file = request.files['file']
        
        if file.filename == '':
            return jsonify({'success': False, 'message': 'No file selected'}), 400
        
        if not allowed_file(file.filename):
            return jsonify({'success': False, 'message': 'File type not allowed'}), 400
        
        # Get form data
        user_id = request.form.get('userId', type=int)
        category = request.form.get('category', 'other')
        loan_id = request.form.get('loanId', type=int)
        
        if not user_id:
            return jsonify({'success': False, 'message': 'User ID required'}), 400
        
        # Validate category
        valid_categories = ['identity', 'income', 'address', 'other']
        if category not in valid_categories:
            category = 'other'
        
        # Generate unique filename
        original_filename = secure_filename(file.filename)
        file_extension = original_filename.rsplit('.', 1)[1].lower()
        unique_filename = f"{uuid.uuid4().hex}.{file_extension}"
        
        # Create user-specific directory
        user_folder = os.path.join(UPLOAD_FOLDER, str(user_id))
        os.makedirs(user_folder, exist_ok=True)
        
        file_path = os.path.join(user_folder, unique_filename)
        
        # Save file
        file.save(file_path)
        file_size = os.path.getsize(file_path)
        
        # Create database record
        new_document = Document(
            user_id=user_id,
            loan_id=loan_id,
            filename=unique_filename,
            original_filename=original_filename,
            file_path=file_path,
            file_type=file_extension,
            file_size=file_size,
            category=category
        )
        
        db.session.add(new_document)
        db.session.commit()
        
        return jsonify({'success': True, 'data': new_document.to_dict()}), 201
    
    # GET - List documents with filters
    user_id = request.args.get('userId', type=int)
    category = request.args.get('category')
    loan_id = request.args.get('loanId', type=int)
    
    query = Document.query
    
    if user_id:
        query = query.filter_by(user_id=user_id)
    if category:
        query = query.filter_by(category=category)
    if loan_id:
        query = query.filter_by(loan_id=loan_id)
    
    documents = query.order_by(Document.upload_date.desc()).all()
    return jsonify({'success': True, 'data': [doc.to_dict() for doc in documents]})

@app.route('/api/documents/<int:document_id>', methods=['GET', 'DELETE', 'PATCH'])
def handle_document(document_id):
    document = Document.query.get(document_id)
    
    if not document:
        return jsonify({'success': False, 'message': 'Document not found'}), 404
    
    if request.method == 'DELETE':
        # Delete file from filesystem
        try:
            if os.path.exists(document.file_path):
                os.remove(document.file_path)
        except Exception as e:
            print(f"Error deleting file: {e}")
        
        # Delete database record
        db.session.delete(document)
        db.session.commit()
        
        return jsonify({'success': True, 'message': 'Document deleted successfully'})
    
    if request.method == 'PATCH':
        data = request.get_json()
        if 'loanId' in data:
            document.loan_id = data['loanId']
            db.session.commit()
            return jsonify({'success': True, 'data': document.to_dict()})
        return jsonify({'success': False, 'message': 'No data to update'}), 400

    # GET
    return jsonify({'success': True, 'data': document.to_dict()})

@app.route('/api/documents/<int:document_id>/download', methods=['GET'])
def download_document(document_id):
    document = Document.query.get(document_id)
    
    if not document:
        return jsonify({'success': False, 'message': 'Document not found'}), 404
    
    if not os.path.exists(document.file_path):
        return jsonify({'success': False, 'message': 'File not found on server'}), 404
    
    return send_file(
        document.file_path,
        as_attachment=True,
        download_name=document.original_filename
    )

@app.route('/api/loans/<int:loan_id>/documents', methods=['GET'])
def get_loan_documents(loan_id):
    """Get all documents for a specific loan"""
    documents = Document.query.filter_by(loan_id=loan_id).order_by(Document.upload_date.desc()).all()
    return jsonify({'success': True, 'data': [doc.to_dict() for doc in documents]})

@app.route('/api/documents/<int:document_id>/verify', methods=['PUT'])
def verify_document(document_id):
    """Verify a document (Officer only)"""
    # In a real app, check if current user is an officer
    document = Document.query.get(document_id)
    
    if not document:
        return jsonify({'success': False, 'message': 'Document not found'}), 404
        
    data = request.get_json()
    verified = data.get('verified', True)
    officer_id = data.get('officerId') # Should get from session/token
    
    document.is_verified = verified
    document.verified_by = officer_id
    
    # Notify user
    if verified:
        notif = Notification(
            user_id=document.user_id,
            title="Document Verified",
            message=f"Your document '{document.original_filename}' has been verified.",
            type='success'
        )
        db.session.add(notif)
    
    db.session.commit()
    
    return jsonify({'success': True, 'data': document.to_dict()})

# ============================================
# NOTIFICATION API ENDPOINTS
# ============================================

@app.route('/api/notifications', methods=['GET'])
def get_notifications():
    """List notifications for a user"""
    user_id = request.args.get('userId', type=int)
    unread_only = request.args.get('unreadOnly', 'false').lower() == 'true'
    
    if not user_id:
        return jsonify({'success': False, 'message': 'User ID required'}), 400
        
    query = Notification.query.filter_by(user_id=user_id)
    
    if unread_only:
        query = query.filter_by(is_read=False)
        
    notifications = query.order_by(Notification.created_at.desc()).all()
    
    return jsonify({
        'success': True, 
        'data': [n.to_dict() for n in notifications],
        'unreadCount': Notification.query.filter_by(user_id=user_id, is_read=False).count()
    })

@app.route('/api/notifications/<int:notification_id>/read', methods=['PATCH'])
def mark_notification_read(notification_id):
    """Mark a notification as read"""
    notification = Notification.query.get(notification_id)
    
    if not notification:
        return jsonify({'success': False, 'message': 'Notification not found'}), 404
        
    notification.is_read = True
    db.session.commit()
    
    return jsonify({'success': True, 'data': notification.to_dict()})

@app.route('/api/notifications/mark-all-read', methods=['POST'])
def mark_all_notifications_read():
    """Mark all notifications for a user as read"""
    data = request.get_json()
    user_id = data.get('userId')
    
    if not user_id:
        return jsonify({'success': False, 'message': 'User ID required'}), 400
        
    Notification.query.filter_by(user_id=user_id, is_read=False).update({Notification.is_read: True})
    db.session.commit()
    
    return jsonify({'success': True, 'message': 'All notifications marked as read'})

# ============================================
# PROFILE API ENDPOINTS
# ============================================

@app.route('/api/profile', methods=['GET'])
def get_profile():
    """Get current user's profile"""
    # In a real app, get user_id from JWT token
    # For now, we'll require it as a query parameter
    user_id = request.args.get('userId', type=int)
    
    if not user_id:
        return jsonify({'success': False, 'message': 'User ID required'}), 400
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404
    
    return jsonify({'success': True, 'data': user.to_dict()})

@app.route('/api/profile', methods=['PUT'])
def update_profile():
    """Update user profile information"""
    data = request.get_json()
    user_id = data.get('userId')
    
    if not user_id:
        return jsonify({'success': False, 'message': 'User ID required'}), 400
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404
    
    # Update personal information
    if 'firstName' in data:
        user.first_name = data['firstName']
    if 'lastName' in data:
        user.last_name = data['lastName']
    if 'phone' in data:
        user.phone = data['phone']
    if 'dateOfBirth' in data:
        from datetime import datetime
        if data['dateOfBirth']:
            user.date_of_birth = datetime.fromisoformat(data['dateOfBirth']).date()
        else:
            user.date_of_birth = None
    if 'occupation' in data:
        user.occupation = data['occupation']
    
    # Update address
    if 'address' in data:
        user.address = data['address']
    if 'city' in data:
        user.city = data['city']
    if 'state' in data:
        user.state = data['state']
    if 'zipCode' in data:
        user.zip_code = data['zipCode']
    if 'country' in data:
        user.country = data['country']
    
    try:
        db.session.commit()
        return jsonify({
            'success': True,
            'message': 'Profile updated successfully',
            'data': user.to_dict()
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/profile/password', methods=['PUT'])
def change_password():
    """Change user password"""
    data = request.get_json()
    user_id = data.get('userId')
    current_password = data.get('currentPassword')
    new_password = data.get('newPassword')
    
    if not user_id or not current_password or not new_password:
        return jsonify({'success': False, 'message': 'Missing required fields'}), 400
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404
    
    # Verify current password
    if not check_password_hash(user.password_hash, current_password):
        return jsonify({'success': False, 'message': 'Current password is incorrect'}), 401
    
    # Validate new password
    if len(new_password) < 8:
        return jsonify({'success': False, 'message': 'Password must be at least 8 characters'}), 400
    
    if current_password == new_password:
        return jsonify({'success': False, 'message': 'New password must be different from current password'}), 400
    
    # Update password
    user.password_hash = generate_password_hash(new_password)
    
    # Notify user
    notif = Notification(
        user_id=user.id,
        title="Password Changed",
        message="Your account password has been changed successfully.",
        type='info'
    )
    db.session.add(notif)
    
    try:
        db.session.commit()
        return jsonify({'success': True, 'message': 'Password updated successfully'})
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/profile/preferences', methods=['PUT'])
def update_preferences():
    """Update notification preferences"""
    data = request.get_json()
    user_id = data.get('userId')
    
    if not user_id:
        return jsonify({'success': False, 'message': 'User ID required'}), 400
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404
    
    # Update preferences
    if 'emailNotifications' in data:
        user.email_notifications = data['emailNotifications']
    if 'smsNotifications' in data:
        user.sms_notifications = data['smsNotifications']
    if 'paymentReminders' in data:
        user.payment_reminders = data['paymentReminders']
    if 'marketingEmails' in data:
        user.marketing_emails = data['marketingEmails']
    
    try:
        db.session.commit()
        return jsonify({
            'success': True,
            'message': 'Preferences updated successfully',
            'data': user.to_dict()
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/profile/settings', methods=['PUT'])
def update_settings():
    """Update account settings"""
    data = request.get_json()
    user_id = data.get('userId')
    
    if not user_id:
        return jsonify({'success': False, 'message': 'User ID required'}), 400
    
    user = User.query.get(user_id)
    
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404
    
    # Update settings
    if 'language' in data:
        user.language = data['language']
    if 'timezone' in data:
        user.timezone = data['timezone']
    if 'twoFactorEnabled' in data:
        user.two_factor_enabled = data['twoFactorEnabled']
    
    try:
        db.session.commit()
        return jsonify({
            'success': True,
            'message': 'Settings updated successfully',
            'data': user.to_dict()
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 500



# ============================================
# PAYMENT API ENDPOINTS
# ============================================

@app.route('/api/payments', methods=['POST'])
def create_payment():
    """Create a new payment record"""
    data = request.get_json()
    
    loan_id = data.get('loanId')
    amount = data.get('amount')
    due_date_str = data.get('dueDate')
    payment_method = data.get('paymentMethod')
    notes = data.get('notes')
    
    if not loan_id or not amount or not due_date_str:
        return jsonify({'success': False, 'message': 'Missing required fields'}), 400
    
    try:
        due_date = datetime.fromisoformat(due_date_str)
    except ValueError:
        return jsonify({'success': False, 'message': 'Invalid date format'}), 400
    
    new_payment = Payment(
        loan_id=loan_id,
        amount=amount,
        due_date=due_date,
        payment_method=payment_method,
        notes=notes,
        status='pending'
    )
    
    db.session.add(new_payment)
    
    # Notify user of new due payment
    notif = Notification(
        user_id=Loan.query.get(loan_id).user_id,
        title="Payment Due",
        message=f"A new payment of {amount} is due on {due_date_str}.",
        type='warning'
    )
    db.session.add(notif)
    
    db.session.commit()
    
    return jsonify({'success': True, 'data': new_payment.to_dict()}), 201

@app.route('/api/payments', methods=['GET'])
def get_payments():
    """List payments with filters"""
    loan_id = request.args.get('loanId', type=int)
    user_id = request.args.get('userId', type=int)
    status = request.args.get('status')
    
    query = Payment.query
    
    if loan_id:
        query = query.filter_by(loan_id=loan_id)
    
    if status:
        query = query.filter_by(status=status)
        
    if user_id:
        query = query.join(Loan).filter(Loan.user_id == user_id)
    
    payments = query.order_by(Payment.due_date.asc()).all()
    return jsonify({'success': True, 'data': [p.to_dict() for p in payments]})

@app.route('/api/payments/<int:payment_id>', methods=['GET'])
def get_payment(payment_id):
    """Get payment details"""
    payment = Payment.query.get(payment_id)
    
    if not payment:
        return jsonify({'success': False, 'message': 'Payment not found'}), 404
    
    return jsonify({'success': True, 'data': payment.to_dict()})

@app.route('/api/payments/<int:payment_id>', methods=['PUT', 'DELETE'])
def handle_payment(payment_id):
    """Update or delete payment"""
    payment = Payment.query.get(payment_id)
    
    if not payment:
        return jsonify({'success': False, 'message': 'Payment not found'}), 404
        
    if request.method == 'DELETE':
        db.session.delete(payment)
        db.session.commit()
        return jsonify({'success': True, 'message': 'Payment deleted successfully'})
    
    # PUT - Update payment
    data = request.get_json()
    
    if 'amount' in data:
        payment.amount = data['amount']
    if 'status' in data:
        payment.status = data['status']
    if 'paymentMethod' in data:
        payment.payment_method = data['paymentMethod']
    if 'transactionId' in data:
        payment.transaction_id = data['transactionId']
    if 'notes' in data:
        payment.notes = data['notes']
    if 'paymentDate' in data and data['paymentDate']:
        try:
            payment.payment_date = datetime.fromisoformat(data['paymentDate'])
        except ValueError:
            pass
            
    db.session.commit()
    return jsonify({'success': True, 'data': payment.to_dict()})

@app.route('/api/loans/<int:loan_id>/payments', methods=['GET'])
def get_loan_payments(loan_id):
    """Get all payments for a specific loan"""
    payments = Payment.query.filter_by(loan_id=loan_id).order_by(Payment.due_date.asc()).all()
    return jsonify({'success': True, 'data': [p.to_dict() for p in payments]})

@app.route('/api/loans/<int:loan_id>/payment-schedule', methods=['GET'])
def get_payment_schedule(loan_id):
    """Generate payment schedule for a loan"""
    loan = Loan.query.get(loan_id)
    
    if not loan:
        return jsonify({'success': False, 'message': 'Loan not found'}), 404
    
    # If loan key doesn't have payments generated yet, generate them dynamically
    # For now, we'll return the calculated schedule
    schedule = payment_utils.generate_payment_schedule(loan)
    
    return jsonify({'success': True, 'data': schedule})

@app.route('/api/payments/<int:payment_id>/process', methods=['POST'])
def process_payment(payment_id):
    """Process a payment (mark as completed)"""
    payment = Payment.query.get(payment_id)
    
    if not payment:
        return jsonify({'success': False, 'message': 'Payment not found'}), 404
    
    data = request.get_json()
    
    # Update payment details
    payment.status = 'completed'
    payment.payment_date = datetime.now()
    
    # Notify user of successful payment
    notif = Notification(
        user_id=payment.loan.user_id,
        title="Payment Successful",
        message=f"Your payment of {payment.amount} for loan #{payment.loan_id} has been processed successfully.",
        type='success'
    )
    db.session.add(notif)
    
    if 'paymentMethod' in data:
        payment.payment_method = data['paymentMethod']
    if 'transactionId' in data:
        payment.transaction_id = data['transactionId']
    if 'notes' in data:
        payment.notes = data['notes']
        
    db.session.commit()
    
    return jsonify({'success': True, 'data': payment.to_dict()})


if __name__ == '__main__':
    # Initialize DB (creates tables if not exist)
    with app.app_context():
        db.create_all()
        
    print("\n" + "="*50)
    print(" HOPE LEND BACKEND IS RUNNING")
    print("="*50)
    print(f" * API Base URL:  http://localhost:5000/api")
    print(f" * Frontend URL:  http://localhost:5000/ (Flask Served)")
    print(f" * Admin Dash:    http://localhost:5000/pages/dashboard/admin.html")
    print("="*50 + "\n")
    
    app.run(debug=True, port=5000, use_reloader=False)
