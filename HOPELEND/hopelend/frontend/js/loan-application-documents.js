// Document Upload for Loan Application
// Add this to the loan application page to enable document uploads during application

let uploadedDocuments = [];
let pendingLoanId = null;

// Add document upload step HTML (insert after Step 3)
const documentUploadStepHTML = `
<div class="form-step" data-step="4">
    <h2 class="step-title">Upload Documents</h2>
    <p class="step-description">Upload required documents to support your application (optional but recommended)</p>

    <div style="background: var(--gray-50); border-radius: var(--radius-xl); padding: var(--space-6); margin-bottom: var(--space-6);">
        <h4 style="font-size: var(--text-base); font-weight: 600; margin-bottom: var(--space-4);">Required Documents:</h4>
        <ul style="color: var(--text-secondary); margin-left: var(--space-6);">
            <li>Identity Proof (Passport, Driver's License, etc.)</li>
            <li>Income Proof (Pay stubs, Tax returns, etc.)</li>
            <li>Address Proof (Utility bill, Bank statement, etc.)</li>
        </ul>
    </div>

    <div style="margin-bottom: var(--space-6);">
        <label for="docCategory" style="display: block; font-weight: 600; margin-bottom: var(--space-2);">
            Document Category
        </label>
        <select id="docCategory" class="form-control">
            <option value="identity">Identity Proof</option>
            <option value="income">Income Proof</option>
            <option value="address">Address Proof</option>
            <option value="other">Other</option>
        </select>
    </div>

    <div style="border: 2px dashed var(--gray-300); border-radius: var(--radius-xl); padding: var(--space-8); text-align: center; margin-bottom: var(--space-6); cursor: pointer;" onclick="document.getElementById('loanDocInput').click()">
        <div style="font-size: 3rem; margin-bottom: var(--space-2);">📤</div>
        <p style="font-weight: 600; margin-bottom: var(--space-2);">Click to upload documents</p>
        <p style="font-size: var(--text-sm); color: var(--text-secondary);">PDF, DOC, DOCX, JPG, PNG (Max 10MB each)</p>
        <input type="file" id="loanDocInput" multiple accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" style="display: none;">
    </div>

    <div id="uploadedDocsList"></div>
</div>
`;

// Handle file upload for loan application
function setupLoanDocumentUpload(userId) {
    const fileInput = document.getElementById('loanDocInput');
    
    if (!fileInput) {
        console.error('File input not found');
        return;
    }
    
    fileInput.addEventListener('change', async (e) => {
        const files = Array.from(e.target.files);
        const category = document.getElementById('docCategory').value;
        
        for (const file of files) {
            await uploadLoanDocument(file, userId, category);
        }
        
        e.target.value = ''; // Reset input
        displayUploadedDocuments();
    });
}

async function uploadLoanDocument(file, userId, category) {
    // Validate file
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
        showToast(`${file.name} is too large (max 10MB)`, 'error');
        return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', userId);
    formData.append('category', category);
    
    // If we have a pending loan ID, attach it
    if (pendingLoanId) {
        formData.append('loanId', pendingLoanId);
    }

    try {
        showToast(`Uploading ${file.name}...`, 'info');
        
        const response = await fetch('http://localhost:5000/api/documents', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${auth.getAuthToken()}`
            },
            body: formData
        });

        const result = await response.json();

        if (result.success) {
            uploadedDocuments.push(result.data);
            showToast(`${file.name} uploaded successfully!`, 'success');
        } else {
            showToast(`Upload failed: ${result.message}`, 'error');
        }
    } catch (error) {
        console.error('Upload error:', error);
        showToast('Upload failed. Please try again.', 'error');
    }
}

function displayUploadedDocuments() {
    const container = document.getElementById('uploadedDocsList');
    
    if (!container) return;
    
    if (uploadedDocuments.length === 0) {
        container.innerHTML = `
            <p style="text-align: center; color: var(--text-secondary); padding: var(--space-4);">
                No documents uploaded yet
            </p>
        `;
        return;
    }
    
    container.innerHTML = `
        <h4 style="font-weight: 600; margin-bottom: var(--space-3);">Uploaded Documents (${uploadedDocuments.length})</h4>
        <div style="display: flex; flex-direction: column; gap: var(--space-2);">
            ${uploadedDocuments.map(doc => `
                <div style="display: flex; align-items: center; justify-content: space-between; padding: var(--space-3); background: var(--gray-50); border-radius: var(--radius-lg);">
                    <div style="display: flex; align-items: center; gap: var(--space-2);">
                        <span style="font-size: 1.5rem;">${getDocIcon(doc.fileType)}</span>
                        <div>
                            <div style="font-weight: 500; font-size: var(--text-sm);">${doc.filename}</div>
                            <div style="font-size: var(--text-xs); color: var(--text-secondary);">
                                ${getCatLabel(doc.category)} • ${formatSize(doc.fileSize)}
                            </div>
                        </div>
                    </div>
                    <span style="color: var(--success); font-size: 1.2rem;">✓</span>
                </div>
            `).join('')}
        </div>
    `;
}

function getDocIcon(type) {
    return type === 'pdf' ? '📄' : ['jpg', 'jpeg', 'png'].includes(type) ? '🖼️' : '📝';
}

function getCatLabel(cat) {
    const labels = { identity: 'ID', income: 'Income', address: 'Address', other: 'Other' };
    return labels[cat] || cat;
}

function formatSize(bytes) {
    return bytes < 1024 * 1024 ? (bytes / 1024).toFixed(0) + ' KB' : (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// Link documents to loan after submission
async function linkDocumentsToLoan(loanId) {
    pendingLoanId = loanId;
    
    // Update all uploaded documents with the loan ID
    for (const doc of uploadedDocuments) {
        try {
            await fetch(`http://localhost:5000/api/documents/${doc.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ loanId: loanId })
            });
        } catch (error) {
            console.error('Error linking document to loan:', error);
        }
    }
}

// Instructions:
// 1. Update totalSteps from 4 to 5
// 2. Insert documentUploadStepHTML after Step 3 (Employment)
// 3. Update step 4 (Review) to data-step="5"
// 4. Call setupLoanDocumentUpload(user.id) on page load
// 5. Call linkDocumentsToLoan(loanId) after successful loan submission
