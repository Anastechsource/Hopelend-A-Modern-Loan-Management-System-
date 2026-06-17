/**
 * HopeLend Notification API Wrapper
 */

const notificationAPI = (function() {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:';
    const API_PORT = '5000';
    const API_BASE_URL = (isLocal && window.location.port !== API_PORT) || window.location.protocol === 'file:'
        ? `http://localhost:${API_PORT}/api` 
        : '/api';

    console.log(`Notification API loaded. Base URL: ${API_BASE_URL}`);

    return {
        /**
         * Get notifications for a user
         * @param {Object} params - { userId, unreadOnly }
         */
        async getNotifications(params = {}) {
            const queryParams = new URLSearchParams();
            if (params.userId) queryParams.append('userId', params.userId);
            if (params.unreadOnly) queryParams.append('unreadOnly', 'true');
            
            try {
                const response = await fetch(`${API_BASE_URL}/notifications?${queryParams.toString()}`);
                return await response.json();
            } catch (error) {
                console.error('Error fetching notifications:', error);
                return { success: false, message: 'Network error' };
            }
        },

        /**
         * Mark a notification as read
         * @param {number} id - Notification ID
         */
        async markAsRead(id) {
            try {
                const response = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
                    method: 'PATCH'
                });
                return await response.json();
            } catch (error) {
                console.error('Error marking notification as read:', error);
                return { success: false, message: 'Network error' };
            }
        },

        /**
         * Mark all notifications as read for a user
         * @param {number} userId 
         */
        async markAllAsRead(userId) {
            try {
                const response = await fetch(`${API_BASE_URL}/notifications/mark-all-read`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ userId })
                });
                return await response.json();
            } catch (error) {
                console.error('Error marking all notifications as read:', error);
                return { success: false, message: 'Network error' };
            }
        }
    };
})();

