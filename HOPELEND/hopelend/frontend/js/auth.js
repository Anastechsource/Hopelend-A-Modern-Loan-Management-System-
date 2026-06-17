// ===================================
// AUTHENTICATION MODULE
// ===================================

(function() {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:';
    const API_PORT = '5000';
    const API_URL = (isLocal && window.location.port !== API_PORT) || window.location.protocol === 'file:'
        ? `http://localhost:${API_PORT}/api` 
        : '/api';

    // Login function
    async function login(email, password, remember = false) {
      try {
        const response = await fetch(`${API_URL}/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, password }),
        });

        const data = await response.json();

        if (response.ok && data.success) {
          // Create session
          const session = {
            user: data.user,
            token: data.token,
            expiresAt:
              Date.now() +
              (remember ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000), // 30 days or 1 day
          };

          // Save to localStorage
          window.storage.set("session", session);

          return {
            success: true,
            user: session.user,
          };
        } else {
          return {
            success: false,
            message: data.message || "Invalid email or password",
          };
        }
      } catch (error) {
        console.error("Login error:", error);
        return {
          success: false,
          message: "An error occurred. Please try again later.",
        };
      }
    }

    // Register function
    async function register(userData) {
      try {
        const response = await fetch(`${API_URL}/register`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(userData),
        });

        const data = await response.json();

        if (response.ok && data.success) {
          // Auto login after successful registration
          return await login(userData.email, userData.password);
        } else {
          return {
            success: false,
            message: data.message || "Registration failed",
          };
        }
      } catch (error) {
        console.error("Registration error:", error);
        return {
          success: false,
          message: "An error occurred. Please try again later.",
        };
      }
    }

    // Logout function
    function logout() {
      window.storage.remove("session");
      window.location.href = "../../index.html";
    }

    // Check if user is authenticated
    function isAuthenticated() {
      const session = window.storage.get("session");

      if (!session) {
        return false;
      }

      // Check if session expired
      if (Date.now() > session.expiresAt) {
        window.storage.remove("session");
        return false;
      }

      return true;
    }

    // Get current user
    function getCurrentUser() {
      const session = window.storage.get("session");
      return session ? session.user : null;
    }

    // Get auth token
    function getAuthToken() {
      const session = window.storage.get("session");
      return session ? session.token : null;
    }

    // Check user role
    function hasRole(role) {
      const user = getCurrentUser();
      return user && user.role === role;
    }

    // Protect route (redirect if not authenticated)
    function protectRoute() {
      if (!isAuthenticated()) {
        window.location.href = "../../pages/auth/login.html";
        return false;
      }
      return true;
    }

    // Protect route by role
    function protectRouteByRole(allowedRoles) {
      if (!isAuthenticated()) {
        window.location.href = "../../pages/auth/login.html";
        return false;
      }

      const user = getCurrentUser();
      if (!allowedRoles.includes(user.role)) {
        showToast("Access denied", "error");
        // Redirect to appropriate dashboard
        setTimeout(() => {
          if (user.role === "admin") {
            window.location.href = "../dashboard/admin.html";
          } else if (user.role === "loan_officer") {
            window.location.href = "../dashboard/officer.html";
          } else {
            window.location.href = "../dashboard/customer.html";
          }
        }, 1000);
        return false;
      }

      return true;
    }

    // Update user profile (Partial implementation for now)
    async function updateProfile(updates) {
      // In a real app, this would be an API call
      // await fetch(`${API_URL}/profile`, ...);

      const session = window.storage.get("session");
      if (!session) {
        return { success: false, message: "Not authenticated" };
      }

      // Update locally for now
      session.user = { ...session.user, ...updates };
      window.storage.set("session", session);

      return { success: true, user: session.user };
    }

    // Change password (Partial implementation)
    async function changePassword(currentPassword, newPassword) {
      // In a real app, API call
      return { success: true, message: "Password changed successfully (mock)" };
    }

    // Export auth functions
    window.auth = {
      login,
      register,
      logout,
      isAuthenticated,
      getCurrentUser,
      getAuthToken,
      hasRole,
      protectRoute,
      protectRouteByRole,
      updateProfile,
      changePassword,
    };

    console.log("Authentication module loaded (Backend API)");
})();
