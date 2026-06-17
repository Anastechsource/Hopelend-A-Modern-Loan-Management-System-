// Profile API Helper Functions
// Base URL for API calls
const BASE_URL = 'http://localhost:5000/api';

/**
 * Get user profile
 * @param {number} userId - User ID
 * @returns {Promise} Profile data
 */
async function getProfile(userId) {
    try {
        const response = await fetch(`${BASE_URL}/profile?userId=${userId}`);
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('Error fetching profile:', error);
        return { success: false, message: 'Failed to fetch profile' };
    }
}

/**
 * Update user profile
 * @param {number} userId - User ID
 * @param {Object} profileData - Profile data to update
 * @returns {Promise} Updated profile data
 */
async function updateProfile(userId, profileData) {
    try {
        const response = await fetch(`${BASE_URL}/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userId,
                ...profileData
            })
        });
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('Error updating profile:', error);
        return { success: false, message: 'Failed to update profile' };
    }
}

/**
 * Change user password
 * @param {number} userId - User ID
 * @param {string} currentPassword - Current password
 * @param {string} newPassword - New password
 * @returns {Promise} Success status
 */
async function changePassword(userId, currentPassword, newPassword) {
    try {
        const response = await fetch(`${BASE_URL}/profile/password`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userId,
                currentPassword,
                newPassword
            })
        });
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('Error changing password:', error);
        return { success: false, message: 'Failed to change password' };
    }
}

/**
 * Update notification preferences
 * @param {number} userId - User ID
 * @param {Object} preferences - Notification preferences
 * @returns {Promise} Updated preferences
 */
async function updatePreferences(userId, preferences) {
    try {
        const response = await fetch(`${BASE_URL}/profile/preferences`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userId,
                ...preferences
            })
        });
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('Error updating preferences:', error);
        return { success: false, message: 'Failed to update preferences' };
    }
}

/**
 * Update account settings
 * @param {number} userId - User ID
 * @param {Object} settings - Account settings
 * @returns {Promise} Updated settings
 */
async function updateSettings(userId, settings) {
    try {
        const response = await fetch(`${BASE_URL}/profile/settings`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                userId,
                ...settings
            })
        });
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('Error updating settings:', error);
        return { success: false, message: 'Failed to update settings' };
    }
}

// Export functions for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        getProfile,
        updateProfile,
        changePassword,
        updatePreferences,
        updateSettings
    };
}
