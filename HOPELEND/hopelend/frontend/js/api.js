// ===================================
// API MODULE (Backend Integration)
// ===================================

(function() {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.protocol === 'file:';
    const API_PORT = '5000';

    // If we are on localhost but NOT on port 5000 (e.g. Live Server port 5500), 
    // OR if we are running from a file (file://),
    // we must point to the backend port. 
    const API_BASE_URL = (isLocal && window.location.port !== API_PORT) || window.location.protocol === 'file:'
        ? `http://localhost:${API_PORT}/api` 
        : '/api';

    // Automatic Backend Health Check
    (async function checkBackend() {
        // Only check if we are in a dev environment (localhost/file) and separately hosted
        if ((isLocal && window.location.port !== API_PORT) || window.location.protocol === 'file:') {
            try {
                // Try to reach the backend root or a known endpoint
                // We use 'no-cors' to just check connectivity without needing valid JSON response
                await fetch(`http://localhost:${API_PORT}/`, { mode: 'no-cors' });
                console.log("Backend connection established.");
            } catch (e) {
                console.warn("Backend not reachable");
                
                // Create a warning notification
                const div = document.createElement('div');
                div.style.cssText = "position:fixed;bottom:20px;right:20px;background:#ff5722;color:white;padding:15px;border-radius:8px;z-index:9999;box-shadow:0 4px 15px rgba(0,0,0,0.3);font-family:sans-serif;animation:slideIn 0.5s ease-out;";
                div.innerHTML = `
                    <div style="font-weight:bold;margin-bottom:5px;display:flex;align-items:center;gap:8px">
                        <span>⚠️</span> Backend Not Detected
                    </div>
                    <div style="font-size:0.9em;opacity:0.9">
                        Please run <code style="background:rgba(255,255,255,0.2);padding:2px 4px;border-radius:4px">run_dev.bat</code> to start the server.
                    </div>
                `;
                document.body.appendChild(div);
            }
        }
    })();

    // Helper for timeout
    async function fetchWithTimeout(resource, options = {}) {
        const { timeout = 8000 } = options;
        
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        
        const response = await fetch(resource, {
            ...options,
            signal: controller.signal  
        });
        clearTimeout(id);
        return response;
    }

    // API Functions
    const api = {
      // Get all loans (with optional filters)
      getLoans: async (filters = {}) => {
        try {
          const params = new URLSearchParams();
          if (filters.customerId || filters.userId) params.append("userId", filters.customerId || filters.userId);
          if (filters.status) params.append("status", filters.status);

          const url = `${API_BASE_URL}/loans${params.toString() ? "?" + params.toString() : ""}`;
          console.log(`Fetching loans from: ${url}`); // Debug log
          
          const response = await fetchWithTimeout(url);
          if (!response.ok) {
              throw new Error(`HTTP error! status: ${response.status}`);
          }
          return await response.json();
        } catch (error) {
          console.error("Error fetching loans:", error);
          if (error.name === 'AbortError') {
              return { success: false, message: "Request timed out. Backend might be down." };
          }
          return { success: false, message: error.message || "Failed to fetch loans" };
        }
      },

      // Get single loan
      getLoan: async (id) => {
        try {
          const response = await fetch(`${API_BASE_URL}/loans/${id}`);
          return await response.json();
        } catch (error) {
          console.error("Error fetching loan:", error);
          return { success: false, message: "Failed to fetch loan" };
        }
      },

      // Create loan
      createLoan: async (loanData) => {
        try {
          const response = await fetch(`${API_BASE_URL}/loans`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify(loanData),
          });
          return await response.json();
        } catch (error) {
          console.error("Error creating loan:", error);
          return { success: false, message: "Failed to create loan" };
        }
      },

      // Update loan status
      updateLoanStatus: async (id, status, notes = "") => {
        try {
          const response = await fetch(`${API_BASE_URL}/loans/${id}/status`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ status, notes }),
          });
          return await response.json();
        } catch (error) {
          console.error("Error updating loan status:", error);
          return { success: false, message: "Failed to update loan status" };
        }
      },

      // Get payments for a loan (Placeholder)
      getPayments: async (loanId) => {
        return { success: true, data: [] }; // Return empty for now
      },
      
      // Verify Document
      verifyDocument: async (docId, verified = true, officerId = 1) => {
        try {
            const response = await fetch(`${API_BASE_URL}/documents/${docId}/verify`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ verified, officerId }),
            });
            return await response.json();
        } catch (error) {
            console.error("Error verifying document:", error);
            return { success: false, message: "Failed to verify document" };
        }
      },

      // Get documents for a loan
      getLoanDocuments: async (loanId) => {
        try {
          const response = await fetch(`${API_BASE_URL}/loans/${loanId}/documents`);
          return await response.json();
        } catch (error) {
          console.error("Error fetching loan documents:", error);
          return { success: false, message: "Failed to fetch documents" };
        }
      },

      // Get document download URL
      getDocumentDownloadUrl: (docId) => {
          return `${API_BASE_URL}/documents/${docId}/download`;
      },

      // Record payment (Placeholder)
      recordPayment: async (paymentData) => {
        return { success: false, message: "Feature coming soon" };
      },

      // Get statistics
      getStatistics: async () => {
        try {
          const response = await fetch(`${API_BASE_URL}/statistics`);
          return await response.json();
        } catch (error) {
          console.error("Error fetching statistics:", error);
          return { success: false, message: "Failed to fetch statistics" };
        }
      },

      // Get users
      getUsers: async () => {
        try {
          const response = await fetch(`${API_BASE_URL}/users`);
          return await response.json(); // Note: backend returns list directly, might need wrapping
        } catch (error) {
          console.error("Error fetching users:", error);
          return { success: false, data: [] };
        }
      },
    };

    // Export API
    window.mockAPI = api; // Keep the same name 'mockAPI' for compatibility with existing code
    window.api = api;

    console.log("API module loaded (Backend Integration)");
})();
