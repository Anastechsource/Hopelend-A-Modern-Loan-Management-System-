// Loan Documents Integration
// Add this script to loan details page to show documents

async function loadLoanDocuments(loanId) {
    try {
        // Use mockAPI if available, otherwise fallback (though mockAPI should be there)
        const result = window.mockAPI ? 
            await window.mockAPI.getLoanDocuments(loanId) : 
            await (await fetch(`http://localhost:5000/api/loans/${loanId}/documents`)).json();
        
        const container = document.getElementById('loanDocuments');
        
        if (!container) {
            console.error('loanDocuments container not found');
            return;
        }
        
        if (result.success && result.data.length > 0) {
            container.innerHTML = `
                <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: var(--space-4);">
                    ${result.data.map(doc => {
                        const isVerified = doc.isVerified === true || doc.is_verified === true || 
                                           doc.isVerified === 1 || doc.is_verified === 1 ||
                                           doc.status === 'verified';
                        
                        const verificationBadge = isVerified ? 
                            `<div style="position: absolute; top: 10px; right: 10px; background: #dcfce7; color: #166534; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: 600;">✓ Verified</div>` :
                            '';
                        
                        // Show verify button ONLY for loan officers and if not already verified
                        const showVerifyBtn = (user.role === 'loan_officer' || user.role === 'admin') && !isVerified;

                        return `
                        <div class="document-card" style="position: relative; border: 1px solid ${isVerified ? '#22c55e' : 'var(--gray-200)'}; border-radius: var(--radius-lg); padding: var(--space-4); background: white;">
                            ${verificationBadge}
                            <div style="display: flex; align-items: center; gap: var(--space-3); margin-bottom: var(--space-3);">
                                <div style="font-size: 2rem;">
                                    ${getDocumentIcon(doc.fileType)}
                                </div>
                                <div style="flex: 1; min-width: 0;">
                                    <div style="font-weight: 600; font-size: var(--text-sm); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                                        ${doc.filename}
                                    </div>
                                    <div style="font-size: var(--text-xs); color: var(--text-secondary);">
                                        ${getCategoryLabel(doc.category)} • ${formatFileSize(doc.fileSize)}
                                    </div>
                                </div>
                            </div>
                            <div style="display: flex; gap: var(--space-2); flex-wrap: wrap;">
                                <a href="${window.mockAPI ? window.mockAPI.getDocumentDownloadUrl(doc.id) : `/api/documents/${doc.id}/download`}" target="_blank" class="btn btn-outline btn-sm" style="flex: 1;">
                                    👁️ View
                                </a>
                                <a href="${window.mockAPI ? window.mockAPI.getDocumentDownloadUrl(doc.id) : `/api/documents/${doc.id}/download`}" download class="btn btn-outline btn-sm">
                                    ⬇️
                                </a>
                                ${showVerifyBtn ? `
                                    <button onclick="verifyDocument(${doc.id})" class="btn btn-success btn-sm" style="width: 100%;">
                                        ✓ Verify
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    `}).join('')}
                </div>
            `;
        } else {
            container.innerHTML = `
                <div style="text-align: center; padding: var(--space-8); color: var(--text-secondary);">
                    <div style="font-size: 3rem; margin-bottom: var(--space-2);">📄</div>
                    <p>No documents uploaded for this loan yet</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading loan documents:', error);
        const container = document.getElementById('loanDocuments');
        if (container) {
            container.innerHTML = `
                <div style="text-align: center; padding: var(--space-8); color: var(--error);">
                    <p>Failed to load documents</p>
                </div>
            `;
        }
    }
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

function getCategoryLabel(category) {
    const labels = {
        'identity': 'Identity Proof',
        'income': 'Income Proof',
        'address': 'Address Proof',
        'other': 'Other'
    };
    return labels[category] || category;
}

function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// Call this function after loading loan details
// Example: loadLoanDocuments(loanId);

// Verify document function
async function verifyDocument(docId) {
    if (!confirm('Are you sure you want to mark this document as verified?')) return;
    
    // Get user ID safely
    const currentUser = window.user || (auth && auth.getCurrentUser());
    const userId = currentUser ? currentUser.id : 1;
    
    try {
        const result = await window.mockAPI.verifyDocument(docId, true, userId);
        
        if (result.success) {
            showToast('Document verified successfully', 'success');
            // Reload documents
            if (typeof window.loanId !== 'undefined') {
                loadLoanDocuments(window.loanId);
                // Also update approval actions if we're on the details page
                if (typeof window.updateApprovalActions === 'function') {
                    // Pass null for docs to force a fresh fetch of all documents
                    window.updateApprovalActions(window.currentLoan, null);
                }
            } else {
                window.location.reload();
            }
        }
 else {
            showToast(result.message || 'Failed to verify document', 'error');
        }
    } catch (error) {
        console.error('Error verifying document:', error);
        showToast('Error verifying document', 'error');
    }
}
