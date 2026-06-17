// Admin Document Management
// Features for admins to view and manage all documents

// Get all documents (admin only)
async function loadAllDocuments(filters = {}) {
    try {
        const params = new URLSearchParams(filters);
        const response = await fetch(`http://localhost:5000/api/documents?${params}`);
        const result = await response.json();
        
        if (result.success) {
            return result.data;
        }
        return [];
    } catch (error) {
        console.error('Error loading documents:', error);
        return [];
    }
}

// Display documents in admin view
function displayAdminDocuments(documents, containerId = 'adminDocuments') {
    const container = document.getElementById(containerId);
    
    if (!container) {
        console.error(`Container ${containerId} not found`);
        return;
    }
    
    if (documents.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: var(--space-12); color: var(--text-secondary);">
                <div style="font-size: 4rem; margin-bottom: var(--space-4);">📄</div>
                <h3 style="margin-bottom: var(--space-2);">No Documents Found</h3>
                <p>No documents match the current filters</p>
            </div>
        `;
        return;
    }
    
    // Group documents by user
    const groupedByUser = documents.reduce((acc, doc) => {
        if (!acc[doc.userId]) {
            acc[doc.userId] = [];
        }
        acc[doc.userId].push(doc);
        return acc;
    }, {});
    
    container.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: var(--space-6);">
            ${Object.entries(groupedByUser).map(([userId, userDocs]) => `
                <div class="card">
                    <div class="card-header" style="background: var(--gray-50);">
                        <h4 class="card-title">User ID: ${userId} (${userDocs.length} documents)</h4>
                    </div>
                    <div class="card-body">
                        <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: var(--space-4);">
                            ${userDocs.map(doc => `
                                <div style="border: 1px solid var(--gray-200); border-radius: var(--radius-lg); padding: var(--space-4); background: white;">
                                    <div style="display: flex; align-items: start; gap: var(--space-3); margin-bottom: var(--space-3);">
                                        <div style="font-size: 2.5rem;">
                                            ${getDocumentIcon(doc.fileType)}
                                        </div>
                                        <div style="flex: 1; min-width: 0;">
                                            <div style="font-weight: 600; font-size: var(--text-sm); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-bottom: var(--space-1);">
                                                ${doc.filename}
                                            </div>
                                            <div style="font-size: var(--text-xs); color: var(--text-secondary); margin-bottom: var(--space-1);">
                                                ${getCategoryBadge(doc.category)}
                                            </div>
                                            <div style="font-size: var(--text-xs); color: var(--text-secondary);">
                                                ${formatFileSize(doc.fileSize)} • ${formatDate(doc.uploadDate)}
                                            </div>
                                            ${doc.loanId ? `
                                                <div style="margin-top: var(--space-2);">
                                                    <a href="../loans/details.html?id=${doc.loanId}" style="font-size: var(--text-xs); color: var(--primary-600);">
                                                        📋 Loan #${doc.loanId}
                                                    </a>
                                                </div>
                                            ` : ''}
                                        </div>
                                    </div>
                                    <div style="display: flex; gap: var(--space-2);">
                                        <button class="btn btn-outline btn-sm" style="flex: 1;" onclick="viewDocument(${doc.id})">
                                            👁️ View
                                        </button>
                                        <button class="btn btn-outline btn-sm" onclick="downloadDocument(${doc.id})">
                                            ⬇️
                                        </button>
                                        <button class="btn btn-outline btn-sm" style="color: var(--error);" onclick="confirmDeleteDocument(${doc.id})">
                                            🗑️
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

function getCategoryBadge(category) {
    const badges = {
        'identity': '<span style="background: #dbeafe; color: #1e40af; padding: 2px 8px; border-radius: 4px; font-weight: 500;">Identity</span>',
        'income': '<span style="background: #d1fae5; color: #065f46; padding: 2px 8px; border-radius: 4px; font-weight: 500;">Income</span>',
        'address': '<span style="background: #fef3c7; color: #92400e; padding: 2px 8px; border-radius: 4px; font-weight: 500;">Address</span>',
        'other': '<span style="background: #e5e7eb; color: #374151; padding: 2px 8px; border-radius: 4px; font-weight: 500;">Other</span>'
    };
    return badges[category] || badges['other'];
}

function getDocumentIcon(fileType) {
    const icons = {
        'pdf': '📄',
        'doc': '📝',
        'docx': '📝',
        'jpg': '🖼️',
        'jpeg': '🖼️',
        'png': '🖼️'
    };
    return icons[fileType] || '📎';
}

function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function confirmDeleteDocument(documentId) {
    if (confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
        deleteDocumentAdmin(documentId);
    }
}

async function deleteDocumentAdmin(documentId) {
    try {
        const response = await fetch(`http://localhost:5000/api/documents/${documentId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('Document deleted successfully', 'success');
            // Reload documents
            const documents = await loadAllDocuments();
            displayAdminDocuments(documents);
        } else {
            showToast('Failed to delete document', 'error');
        }
    } catch (error) {
        console.error('Error deleting document:', error);
        showToast('Error deleting document', 'error');
    }
}

// Document filters for admin
function setupDocumentFilters() {
    const filterHTML = `
        <div class="card" style="margin-bottom: var(--space-6);">
            <div class="card-body">
                <h4 style="margin-bottom: var(--space-4);">Filter Documents</h4>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: var(--space-4);">
                    <div class="form-group">
                        <label for="filterUserId">User ID</label>
                        <input type="number" id="filterUserId" class="form-control" placeholder="All users">
                    </div>
                    <div class="form-group">
                        <label for="filterCategory">Category</label>
                        <select id="filterCategory" class="form-control">
                            <option value="">All Categories</option>
                            <option value="identity">Identity Proof</option>
                            <option value="income">Income Proof</option>
                            <option value="address">Address Proof</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="filterLoanId">Loan ID</label>
                        <input type="number" id="filterLoanId" class="form-control" placeholder="All loans">
                    </div>
                    <div class="form-group" style="display: flex; align-items: flex-end;">
                        <button class="btn btn-primary" onclick="applyDocumentFilters()" style="width: 100%;">
                            Apply Filters
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    return filterHTML;
}

async function applyDocumentFilters() {
    const filters = {};
    
    const userId = document.getElementById('filterUserId')?.value;
    const category = document.getElementById('filterCategory')?.value;
    const loanId = document.getElementById('filterLoanId')?.value;
    
    if (userId) filters.userId = userId;
    if (category) filters.category = category;
    if (loanId) filters.loanId = loanId;
    
    const documents = await loadAllDocuments(filters);
    displayAdminDocuments(documents);
}

// Initialize admin documents page
async function initAdminDocuments() {
    // Add filters
    const filtersContainer = document.getElementById('documentFilters');
    if (filtersContainer) {
        filtersContainer.innerHTML = setupDocumentFilters();
    }
    
    // Load all documents
    const documents = await loadAllDocuments();
    displayAdminDocuments(documents);
}

// Usage:
// Call initAdminDocuments() on page load for admin documents page
