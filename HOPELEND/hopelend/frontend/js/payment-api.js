/**
 * Payment API Helper Functions
 * Handles all payment-related interactions with the backend
 */

const paymentAPI = {
    // Base URL for API calls
    baseUrl: 'http://localhost:5000/api',

    /**
     * Get headers for requests
     */
    getHeaders: function() {
        const token = localStorage.getItem('token');
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        };
    },

    /**
     * Create a new payment record
     * @param {Object} paymentData - { loanId, amount, dueDate, paymentMethod, notes }
     */
    createPayment: async function(paymentData) {
        try {
            const response = await fetch(`${this.baseUrl}/payments`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(paymentData)
            });
            return await response.json();
        } catch (error) {
            console.error('Error creating payment:', error);
            return { success: false, message: 'Network error' };
        }
    },

    /**
     * Get payments with optional filters
     * @param {Object} filters - { loanId, userId, status }
     */
    getPayments: async function(filters = {}) {
        try {
            const queryParams = new URLSearchParams(filters).toString();
            const response = await fetch(`${this.baseUrl}/payments?${queryParams}`, {
                method: 'GET',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('Error fetching payments:', error);
            return { success: false, message: 'Network error' };
        }
    },

    /**
     * Get payment details by ID
     * @param {number} id - Payment ID
     */
    getPaymentById: async function(id) {
        try {
            const response = await fetch(`${this.baseUrl}/payments/${id}`, {
                method: 'GET',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('Error fetching payment details:', error);
            return { success: false, message: 'Network error' };
        }
    },

    /**
     * Process a payment (mark as completed)
     * @param {number} id - Payment ID
     * @param {Object} data - { paymentMethod, transactionId, notes }
     */
    processPayment: async function(id, data) {
        try {
            const response = await fetch(`${this.baseUrl}/payments/${id}/process`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(data)
            });
            return await response.json();
        } catch (error) {
            console.error('Error processing payment:', error);
            return { success: false, message: 'Network error' };
        }
    },

    /**
     * Get payment schedule for a loan
     * @param {number} loanId - Loan ID
     */
    getPaymentSchedule: async function(loanId) {
        try {
            const response = await fetch(`${this.baseUrl}/loans/${loanId}/payment-schedule`, {
                method: 'GET',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('Error fetching payment schedule:', error);
            return { success: false, message: 'Network error' };
        }
    },

    /**
     * Get all payments for a specific loan
     * @param {number} loanId - Loan ID
     */
    getLoanPayments: async function(loanId) {
        try {
            const response = await fetch(`${this.baseUrl}/loans/${loanId}/payments`, {
                method: 'GET',
                headers: this.getHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('Error fetching loan payments:', error);
            return { success: false, message: 'Network error' };
        }
    }
};

// Export to window
window.paymentAPI = paymentAPI;
console.log('Payment API loaded');
