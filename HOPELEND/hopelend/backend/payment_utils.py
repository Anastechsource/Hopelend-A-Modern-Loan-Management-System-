"""
Payment Utility Functions
Helper functions for payment calculations, EMI computation, and payment schedule generation
"""

from datetime import datetime, timedelta
from dateutil.relativedelta import relativedelta


def calculate_emi(principal, annual_rate, months):
    """
    Calculate EMI (Equated Monthly Installment) using the standard formula.
    
    Formula: EMI = [P x R x (1+R)^N] / [(1+R)^N-1]
    where:
        P = Principal loan amount
        R = Monthly interest rate (annual_rate / 12 / 100)
        N = Loan tenure in months
    
    Args:
        principal (float): Principal loan amount
        annual_rate (float): Annual interest rate in percentage
        months (int): Loan tenure in months
    
    Returns:
        float: Monthly EMI amount rounded to 2 decimal places
    """
    if annual_rate == 0:
        return round(principal / months, 2)
    
    monthly_rate = annual_rate / 12 / 100
    emi = (principal * monthly_rate * (1 + monthly_rate)**months) / \
          ((1 + monthly_rate)**months - 1)
    
    return round(emi, 2)


def calculate_total_payment(principal, annual_rate, months):
    """
    Calculate total amount to be paid (principal + interest)
    
    Args:
        principal (float): Principal loan amount
        annual_rate (float): Annual interest rate in percentage
        months (int): Loan tenure in months
    
    Returns:
        float: Total amount to be paid
    """
    emi = calculate_emi(principal, annual_rate, months)
    total = emi * months
    return round(total, 2)


def calculate_total_interest(principal, annual_rate, months):
    """
    Calculate total interest to be paid
    
    Args:
        principal (float): Principal loan amount
        annual_rate (float): Annual interest rate in percentage
        months (int): Loan tenure in months
    
    Returns:
        float: Total interest amount
    """
    total_payment = calculate_total_payment(principal, annual_rate, months)
    interest = total_payment - principal
    return round(interest, 2)


def generate_payment_schedule(loan, start_date=None):
    """
    Generate complete payment schedule for a loan with amortization details
    
    Args:
        loan: Loan object with amount, interest_rate, term_months
        start_date (datetime, optional): Start date for payment schedule. 
                                        Defaults to loan creation date or today.
    
    Returns:
        dict: Payment schedule with monthly breakdown
    """
    principal = loan.amount
    rate = loan.interest_rate
    months = loan.term_months
    
    # Determine start date
    if start_date is None:
        start_date = loan.created_at if loan.created_at else datetime.now()
    
    # Calculate EMI and totals
    emi = calculate_emi(principal, rate, months)
    total_payment = calculate_total_payment(principal, rate, months)
    total_interest = calculate_total_interest(principal, rate, months)
    
    # Generate monthly schedule
    schedule = []
    balance = principal
    monthly_rate = rate / 12 / 100
    
    for month in range(1, months + 1):
        # Calculate due date (add months to start date)
        due_date = start_date + relativedelta(months=month)
        
        # Calculate interest for this month
        interest = balance * monthly_rate
        
        # Calculate principal payment
        principal_payment = emi - interest
        
        # Update balance
        balance -= principal_payment
        
        # Ensure balance doesn't go negative due to rounding
        if balance < 0:
            balance = 0
        
        schedule.append({
            'month': month,
            'dueDate': due_date.strftime('%Y-%m-%d'),
            'emi': round(emi, 2),
            'principal': round(principal_payment, 2),
            'interest': round(interest, 2),
            'totalPayment': round(emi, 2),
            'balance': round(balance, 2),
            'status': 'pending'  # Default status
        })
    
    return {
        'loanId': loan.id,
        'principal': principal,
        'interestRate': rate,
        'termMonths': months,
        'monthlyPayment': emi,
        'totalAmount': total_payment,
        'totalInterest': total_interest,
        'schedule': schedule
    }


def check_overdue_payments(db, Payment):
    """
    Check for overdue payments and update their status
    
    Args:
        db: Database session
        Payment: Payment model class
    
    Returns:
        int: Number of payments marked as overdue
    """
    now = datetime.now()
    
    # Find all pending payments with due date in the past
    overdue_payments = Payment.query.filter(
        Payment.status == 'pending',
        Payment.due_date < now
    ).all()
    
    # Update status to overdue
    for payment in overdue_payments:
        payment.status = 'overdue'
    
    if overdue_payments:
        db.session.commit()
    
    return len(overdue_payments)


def get_payment_summary(loan):
    """
    Get payment summary for a loan
    
    Args:
        loan: Loan object
    
    Returns:
        dict: Payment summary with totals and counts
    """
    payments = loan.payments
    
    total_paid = sum(p.amount for p in payments if p.status == 'completed')
    total_pending = sum(p.amount for p in payments if p.status in ['pending', 'overdue'])
    
    completed_count = len([p for p in payments if p.status == 'completed'])
    pending_count = len([p for p in payments if p.status == 'pending'])
    overdue_count = len([p for p in payments if p.status == 'overdue'])
    
    return {
        'totalPaid': round(total_paid, 2),
        'totalPending': round(total_pending, 2),
        'completedPayments': completed_count,
        'pendingPayments': pending_count,
        'overduePayments': overdue_count,
        'totalPayments': len(payments)
    }


def validate_payment_amount(payment_amount, due_amount, allow_partial=False):
    """
    Validate payment amount
    
    Args:
        payment_amount (float): Amount being paid
        due_amount (float): Amount due
        allow_partial (bool): Whether to allow partial payments
    
    Returns:
        tuple: (is_valid, message)
    """
    if payment_amount <= 0:
        return False, "Payment amount must be greater than 0"
    
    if not allow_partial and payment_amount < due_amount:
        return False, f"Payment amount must be at least {due_amount}"
    
    if payment_amount > due_amount * 1.5:  # Prevent overpayment beyond 150%
        return False, f"Payment amount exceeds maximum allowed (150% of due amount)"
    
    return True, "Valid payment amount"
