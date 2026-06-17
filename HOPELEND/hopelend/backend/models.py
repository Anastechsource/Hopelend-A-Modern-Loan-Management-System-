from database import db

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(50), nullable=False, default='customer')
    first_name = db.Column(db.String(100), nullable=False)
    last_name = db.Column(db.String(100), nullable=False)
    phone = db.Column(db.String(20))
    
    # Personal Information
    date_of_birth = db.Column(db.Date, nullable=True)
    occupation = db.Column(db.String(100), nullable=True)
    
    # Address
    address = db.Column(db.String(200), nullable=True)
    city = db.Column(db.String(100), nullable=True)
    state = db.Column(db.String(50), nullable=True)
    zip_code = db.Column(db.String(20), nullable=True)
    country = db.Column(db.String(100), default='United States')
    
    # Notification Preferences
    email_notifications = db.Column(db.Boolean, default=True)
    sms_notifications = db.Column(db.Boolean, default=True)
    payment_reminders = db.Column(db.Boolean, default=True)
    marketing_emails = db.Column(db.Boolean, default=False)
    
    # Account Settings
    language = db.Column(db.String(10), default='en')
    timezone = db.Column(db.String(50), default='est')
    two_factor_enabled = db.Column(db.Boolean, default=False)
    
    # Metadata
    created_at = db.Column(db.DateTime, default=db.func.current_timestamp())
    # Metadata
    created_at = db.Column(db.DateTime, default=db.func.current_timestamp())
    updated_at = db.Column(db.DateTime, default=db.func.current_timestamp(), onupdate=db.func.current_timestamp())
    
    # Financial Info
    credit_score = db.Column(db.Integer, nullable=True)  # Simulated credit score

    def to_dict(self):
        return {
            'id': self.id,
            'email': self.email,
            'role': self.role,
            'firstName': self.first_name,
            'lastName': self.last_name,
            'phone': self.phone,
            'dateOfBirth': self.date_of_birth.isoformat() if self.date_of_birth else None,
            'occupation': self.occupation,
            'address': self.address,
            'city': self.city,
            'state': self.state,
            'zipCode': self.zip_code,
            'country': self.country,
            'preferences': {
                'emailNotifications': self.email_notifications,
                'smsNotifications': self.sms_notifications,
                'paymentReminders': self.payment_reminders,
                'marketingEmails': self.marketing_emails
            },
            'settings': {
                'language': self.language,
                'timezone': self.timezone,
                'twoFactorEnabled': self.two_factor_enabled
            },
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None,
            'creditScore': self.credit_score
        }

class Notification(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    title = db.Column(db.String(100), nullable=False)
    message = db.Column(db.Text, nullable=False)
    type = db.Column(db.String(20), default='info') # info, success, warning, danger
    is_read = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=db.func.current_timestamp())

    user = db.relationship('User', backref=db.backref('notifications', lazy=True, order_by="desc(Notification.created_at)"))

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'title': self.title,
            'message': self.message,
            'type': self.type,
            'isRead': self.is_read,
            'createdAt': self.created_at.isoformat() if self.created_at else None
        }

class Loan(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    loan_type = db.Column(db.String(50), nullable=False)
    status = db.Column(db.String(20), default='pending')  # pending, approved, rejected, disbursed
    term_months = db.Column(db.Integer, nullable=False)
    purpose = db.Column(db.String(200))
    
    # Payment-related fields
    interest_rate = db.Column(db.Float, default=10.0)  # Annual interest rate in percentage
    monthly_payment = db.Column(db.Float, nullable=True)  # Calculated EMI
    total_amount = db.Column(db.Float, nullable=True)  # Principal + Interest
    customer_name = db.Column(db.String(200), nullable=True) # Denormalized for direct DB visibility
    
    created_at = db.Column(db.DateTime, default=db.func.current_timestamp())
    
    # Relationship to access user info (optional but helpful)
    user = db.relationship('User', backref=db.backref('loans', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'customerId': self.user_id,
            'customerName': f"{self.user.first_name} {self.user.last_name}",
            'amount': self.amount,
            'loanType': self.loan_type,
            'status': self.status,
            'termMonths': self.term_months,
            'purpose': self.purpose,
            'interestRate': self.interest_rate,
            'monthlyPayment': self.monthly_payment,
            'totalAmount': self.total_amount,
            'monthlyPayment': self.monthly_payment,
            'totalAmount': self.total_amount,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'customerCreditScore': self.user.credit_score
        }

class Document(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    loan_id = db.Column(db.Integer, db.ForeignKey('loan.id'), nullable=True)
    filename = db.Column(db.String(255), nullable=False)
    original_filename = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_type = db.Column(db.String(50), nullable=False)  # pdf, jpg, png, doc, docx
    file_size = db.Column(db.Integer, nullable=False)  # in bytes
    category = db.Column(db.String(50), nullable=False)  # identity, income, address, other
    category = db.Column(db.String(50), nullable=False)  # identity, income, address, other
    upload_date = db.Column(db.DateTime, default=db.func.current_timestamp())
    is_verified = db.Column(db.Boolean, default=False)
    verified_by = db.Column(db.Integer, nullable=True)  # User ID of officer who verified this doc
    
    # Relationships
    user = db.relationship('User', backref=db.backref('documents', lazy=True))
    loan = db.relationship('Loan', backref=db.backref('documents', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'userId': self.user_id,
            'loanId': self.loan_id,
            'filename': self.original_filename,
            'fileType': self.file_type,
            'fileSize': self.file_size,
            'category': self.category,
            'category': self.category,
            'uploadDate': self.upload_date.isoformat() if self.upload_date else None,
            'isVerified': self.is_verified,
            'verifiedBy': self.verified_by
        }

class Payment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    loan_id = db.Column(db.Integer, db.ForeignKey('loan.id'), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    payment_date = db.Column(db.DateTime, nullable=True)  # Actual payment date
    due_date = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.String(20), default='pending')  # pending, completed, overdue, failed, partial
    payment_method = db.Column(db.String(50), nullable=True)  # bank_transfer, card, check, cash
    transaction_id = db.Column(db.String(100), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=db.func.current_timestamp())
    updated_at = db.Column(db.DateTime, default=db.func.current_timestamp(), onupdate=db.func.current_timestamp())
    
    # Relationship
    loan = db.relationship('Loan', backref=db.backref('payments', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'loanId': self.loan_id,
            'amount': self.amount,
            'paymentDate': self.payment_date.isoformat() if self.payment_date else None,
            'dueDate': self.due_date.isoformat() if self.due_date else None,
            'status': self.status,
            'paymentMethod': self.payment_method,
            'transactionId': self.transaction_id,
            'notes': self.notes,
            'createdAt': self.created_at.isoformat() if self.created_at else None,
            'updatedAt': self.updated_at.isoformat() if self.updated_at else None
        }

