// ===================================
// AMORTIZATION CALCULATOR
// Loan calculation utilities
// ===================================

/**
 * Calculate monthly payment using PMT formula
 * PMT = P * (r * (1 + r)^n) / ((1 + r)^n - 1)
 * 
 * @param {number} principal - Loan amount
 * @param {number} annualRate - Annual interest rate (as percentage, e.g., 5 for 5%)
 * @param {number} termMonths - Loan term in months
 * @returns {number} Monthly payment amount
 */
function calculateMonthlyPayment(principal, annualRate, termMonths) {
    if (principal <= 0 || termMonths <= 0) {
        return 0;
    }

    // Handle zero interest rate
    if (annualRate === 0) {
        return principal / termMonths;
    }

    // Convert annual rate to monthly rate (as decimal)
    const monthlyRate = (annualRate / 100) / 12;

    // Calculate monthly payment
    const payment = principal * (monthlyRate * Math.pow(1 + monthlyRate, termMonths)) / 
                    (Math.pow(1 + monthlyRate, termMonths) - 1);

    return payment;
}

/**
 * Generate complete amortization schedule
 * 
 * @param {number} principal - Loan amount
 * @param {number} annualRate - Annual interest rate (as percentage)
 * @param {number} termMonths - Loan term in months
 * @param {Date} startDate - Loan start date (optional)
 * @returns {Array} Array of payment objects
 */
function generateAmortizationSchedule(principal, annualRate, termMonths, startDate = new Date()) {
    const monthlyPayment = calculateMonthlyPayment(principal, annualRate, termMonths);
    const monthlyRate = (annualRate / 100) / 12;
    
    let balance = principal;
    const schedule = [];

    for (let month = 1; month <= termMonths; month++) {
        // Calculate interest for this month
        const interestPayment = balance * monthlyRate;
        
        // Calculate principal payment
        const principalPayment = monthlyPayment - interestPayment;
        
        // Update balance
        balance -= principalPayment;
        
        // Ensure balance doesn't go negative due to rounding
        if (balance < 0.01) balance = 0;

        // Calculate payment date
        const paymentDate = new Date(startDate);
        paymentDate.setMonth(paymentDate.getMonth() + month);

        schedule.push({
            month,
            paymentDate: paymentDate.toISOString().split('T')[0],
            payment: monthlyPayment,
            principal: principalPayment,
            interest: interestPayment,
            balance: balance
        });
    }

    return schedule;
}

/**
 * Calculate total interest paid over loan term
 * 
 * @param {number} principal - Loan amount
 * @param {number} annualRate - Annual interest rate (as percentage)
 * @param {number} termMonths - Loan term in months
 * @returns {number} Total interest amount
 */
function calculateTotalInterest(principal, annualRate, termMonths) {
    const monthlyPayment = calculateMonthlyPayment(principal, annualRate, termMonths);
    const totalPaid = monthlyPayment * termMonths;
    return totalPaid - principal;
}

/**
 * Calculate remaining balance after N payments
 * 
 * @param {number} principal - Original loan amount
 * @param {number} annualRate - Annual interest rate (as percentage)
 * @param {number} termMonths - Total loan term in months
 * @param {number} paymentsMade - Number of payments already made
 * @returns {number} Remaining balance
 */
function calculateRemainingBalance(principal, annualRate, termMonths, paymentsMade) {
    if (paymentsMade >= termMonths) {
        return 0;
    }

    const monthlyRate = (annualRate / 100) / 12;
    const monthlyPayment = calculateMonthlyPayment(principal, annualRate, termMonths);

    // Calculate remaining balance using formula
    const remainingMonths = termMonths - paymentsMade;
    const balance = monthlyPayment * ((Math.pow(1 + monthlyRate, remainingMonths) - 1) / 
                    (monthlyRate * Math.pow(1 + monthlyRate, remainingMonths)));

    return balance;
}

/**
 * Calculate loan summary statistics
 * 
 * @param {number} principal - Loan amount
 * @param {number} annualRate - Annual interest rate (as percentage)
 * @param {number} termMonths - Loan term in months
 * @returns {Object} Loan summary object
 */
function calculateLoanSummary(principal, annualRate, termMonths) {
    const monthlyPayment = calculateMonthlyPayment(principal, annualRate, termMonths);
    const totalInterest = calculateTotalInterest(principal, annualRate, termMonths);
    const totalPaid = monthlyPayment * termMonths;

    return {
        principal: principal,
        interestRate: annualRate,
        termMonths: termMonths,
        termYears: (termMonths / 12).toFixed(1),
        monthlyPayment: monthlyPayment,
        totalInterest: totalInterest,
        totalPaid: totalPaid,
        interestPercentage: ((totalInterest / principal) * 100).toFixed(2)
    };
}

/**
 * Calculate loan affordability (max loan based on monthly payment)
 * 
 * @param {number} monthlyPayment - Maximum affordable monthly payment
 * @param {number} annualRate - Annual interest rate (as percentage)
 * @param {number} termMonths - Loan term in months
 * @returns {number} Maximum affordable loan amount
 */
function calculateAffordableLoan(monthlyPayment, annualRate, termMonths) {
    if (annualRate === 0) {
        return monthlyPayment * termMonths;
    }

    const monthlyRate = (annualRate / 100) / 12;
    
    // Reverse PMT formula to solve for principal
    const principal = monthlyPayment * ((Math.pow(1 + monthlyRate, termMonths) - 1) / 
                      (monthlyRate * Math.pow(1 + monthlyRate, termMonths)));

    return principal;
}

/**
 * Compare two loan scenarios
 * 
 * @param {Object} loan1 - First loan parameters {principal, rate, term}
 * @param {Object} loan2 - Second loan parameters {principal, rate, term}
 * @returns {Object} Comparison results
 */
function compareLoans(loan1, loan2) {
    const summary1 = calculateLoanSummary(loan1.principal, loan1.rate, loan1.term);
    const summary2 = calculateLoanSummary(loan2.principal, loan2.rate, loan2.term);

    return {
        loan1: summary1,
        loan2: summary2,
        monthlyPaymentDiff: summary2.monthlyPayment - summary1.monthlyPayment,
        totalInterestDiff: summary2.totalInterest - summary1.totalInterest,
        totalPaidDiff: summary2.totalPaid - summary1.totalPaid
    };
}

/**
 * Calculate early payoff savings
 * 
 * @param {number} principal - Loan amount
 * @param {number} annualRate - Annual interest rate (as percentage)
 * @param {number} termMonths - Original loan term in months
 * @param {number} extraPayment - Extra monthly payment amount
 * @returns {Object} Payoff analysis
 */
function calculateEarlyPayoff(principal, annualRate, termMonths, extraPayment) {
    const monthlyRate = (annualRate / 100) / 12;
    const regularPayment = calculateMonthlyPayment(principal, annualRate, termMonths);
    const totalPayment = regularPayment + extraPayment;

    let balance = principal;
    let monthsToPayoff = 0;
    let totalInterestPaid = 0;

    while (balance > 0 && monthsToPayoff < termMonths) {
        const interestPayment = balance * monthlyRate;
        const principalPayment = totalPayment - interestPayment;
        
        totalInterestPaid += interestPayment;
        balance -= principalPayment;
        monthsToPayoff++;

        if (balance < 0) balance = 0;
    }

    const originalInterest = calculateTotalInterest(principal, annualRate, termMonths);
    const interestSaved = originalInterest - totalInterestPaid;
    const monthsSaved = termMonths - monthsToPayoff;

    return {
        originalMonths: termMonths,
        newMonths: monthsToPayoff,
        monthsSaved: monthsSaved,
        yearsSaved: (monthsSaved / 12).toFixed(1),
        originalInterest: originalInterest,
        newInterest: totalInterestPaid,
        interestSaved: interestSaved,
        extraPaymentTotal: extraPayment * monthsToPayoff
    };
}

/**
 * Format amortization schedule as HTML table
 * 
 * @param {Array} schedule - Amortization schedule array
 * @param {number} maxRows - Maximum rows to display (0 for all)
 * @returns {string} HTML table string
 */
function formatScheduleAsTable(schedule, maxRows = 0) {
    const rows = maxRows > 0 ? schedule.slice(0, maxRows) : schedule;
    
    let html = `
        <table class="table">
            <thead>
                <tr>
                    <th>Month</th>
                    <th>Date</th>
                    <th>Payment</th>
                    <th>Principal</th>
                    <th>Interest</th>
                    <th>Balance</th>
                </tr>
            </thead>
            <tbody>
    `;

    rows.forEach(row => {
        html += `
            <tr>
                <td>${row.month}</td>
                <td>${formatDate(row.paymentDate)}</td>
                <td>${formatCurrency(row.payment)}</td>
                <td>${formatCurrency(row.principal)}</td>
                <td>${formatCurrency(row.interest)}</td>
                <td>${formatCurrency(row.balance)}</td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
    `;

    if (maxRows > 0 && schedule.length > maxRows) {
        html += `<p class="text-center text-secondary" style="margin-top: var(--space-4);">
            Showing ${maxRows} of ${schedule.length} payments
        </p>`;
    }

    return html;
}

// Export amortization functions
window.amortization = {
    calculateMonthlyPayment,
    generateAmortizationSchedule,
    calculateTotalInterest,
    calculateRemainingBalance,
    calculateLoanSummary,
    calculateAffordableLoan,
    compareLoans,
    calculateEarlyPayoff,
    formatScheduleAsTable
};

console.log('Amortization calculator loaded');
