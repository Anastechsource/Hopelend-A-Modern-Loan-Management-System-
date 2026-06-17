# Document Management Enhancements - Implementation Guide

## ✅ Completed

### 1. Document Viewer Utility

**File:** `hopelend/frontend/js/document-viewer.js`

**Features:**

- Modal-based document viewer
- PDF preview using iframe
- Image preview for JPG/PNG files
- Fallback for unsupported file types
- Download button in viewer

**Usage:**

```html
<!-- Add to any page that needs document viewing -->
<script src="../../js/document-viewer.js"></script>

<!-- Call the function -->
<button onclick="viewDocument(documentId)">View Document</button>
```

### 2. Loan Documents Integration

**File:** `hopelend/frontend/js/loan-documents.js`

**Features:**

- Load documents for a specific loan
- Display documents in a grid layout
- View and download buttons
- Empty state when no documents exist

**Usage:**

```html
<!-- Add to loan details page -->
<script src="../../js/loan-documents.js"></script>

<!-- Add this HTML where you want documents to appear -->
<div class="detail-card" id="documentsSection">
  <h3>📄 Loan Documents</h3>
  <div id="loanDocuments"></div>
</div>

<!-- Call after loading loan details -->
<script>
  loadLoanDocuments(loanId);
</script>
```

### 3. Loan Application Document Upload

**File:** `hopelend/frontend/js/loan-application-documents.js`

**Features:**

- Document upload step in loan application
- Category selection for each upload
- Real-time upload progress
- Link documents to loan after submission

**Integration Steps:**

1. Update `totalSteps` from 4 to 5 in `apply.html`
2. Add step indicator for documents
3. Insert document upload step HTML
4. Call `setupLoanDocumentUpload(user.id)` on page load
5. Call `linkDocumentsToLoan(loanId)` after loan submission

### 4. Category Dropdown Enhancement

**File:** `hopelend/frontend/pages/documents/index.html`

**Status:** JavaScript updated ✅

- Upload function now reads from `documentCategory` dropdown
- Falls back to 'other' if dropdown not found

**Manual Step Required:**
Insert this HTML in `documents/index.html` before the "Choose Files" button (around line 299):

```html
<!-- Category Selection -->
<div style="margin-bottom: var(--space-4);">
  <label
    for="documentCategory"
    style="display: block; font-weight: 600; margin-bottom: var(--space-2); color: var(--text-primary);"
  >
    Document Category
  </label>
  <select
    id="documentCategory"
    class="form-select"
    style="max-width: 300px; margin: 0 auto; padding: var(--space-3); border: 2px solid var(--gray-300); border-radius: var(--radius-lg); font-size: var(--text-base); background: white;"
  >
    <option value="identity">Identity Proof</option>
    <option value="income">Income Proof</option>
    <option value="address">Address Proof</option>
    <option value="other" selected>Other</option>
  </select>
</div>
```

## 📋 Integration Checklist

### For Loan Details Page (`pages/loans/details.html`)

- [ ] Add document viewer script: `<script src="../../js/document-viewer.js"></script>`
- [ ] Add loan documents script: `<script src="../../js/loan-documents.js"></script>`
- [ ] Add documents section HTML (see loan-documents.js for code)
- [ ] Call `loadLoanDocuments(loanId)` after loading loan details

### For Loan Application Page (`pages/loans/apply.html`)

- [ ] Add document viewer script: `<script src="../../js/document-viewer.js"></script>`
- [ ] Add loan application documents script: `<script src="../../js/loan-application-documents.js"></script>`
- [ ] Update `totalSteps` from 4 to 5
- [ ] Add 5th step indicator for "Documents"
- [ ] Insert document upload step HTML (see loan-application-documents.js)
- [ ] Update Review step from `data-step="4"` to `data-step="5"`
- [ ] Call `setupLoanDocumentUpload(user.id)` on page load
- [ ] Call `linkDocumentsToLoan(loanId)` after successful submission

### For Documents Page (`pages/documents/index.html`)

- [ ] Add document viewer script: `<script src="../../js/document-viewer.js"></script>`
- [ ] Insert category dropdown HTML (see above)
- [ ] Update existing `viewDocument()` calls to use new viewer

## 🎯 Quick Start

### Minimal Integration (Just Document Viewing)

Add to any page:

```html
<script src="../../js/document-viewer.js"></script>
<button onclick="viewDocument(123)">View Document</button>
```

### Full Integration (All Features)

1. **Documents Page:** Add category dropdown HTML
2. **Loan Details:** Add scripts + HTML section + call `loadLoanDocuments()`
3. **Loan Application:** Add scripts + update steps + add upload step

## 🔧 Backend Requirements

All backend endpoints are already implemented:

- ✅ `GET /api/documents/:id` - Get document metadata
- ✅ `GET /api/documents/:id/download` - Download file
- ✅ `POST /api/documents` - Upload document
- ✅ `GET /api/loans/:loanId/documents` - Get loan documents
- ✅ `DELETE /api/documents/:id` - Delete document

## 📝 Notes

- All scripts are standalone and can be used independently
- Document viewer automatically handles PDF, images, and other file types
- File size validation (10MB max) is enforced on both client and server
- Category dropdown is optional - defaults to 'other' if not present
