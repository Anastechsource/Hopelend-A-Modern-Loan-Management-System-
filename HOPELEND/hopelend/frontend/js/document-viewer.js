// Document Viewer Utility
// Add this to your main.js or create a new documents-viewer.js file

// Create document viewer modal
function createDocumentViewer() {
  const viewerHTML = `
        <div id="documentViewerModal" class="modal" style="display: none;">
            <div class="modal-overlay" onclick="closeDocumentViewer()"></div>
            <div class="modal-content" style="max-width: 90vw; max-height: 90vh; width: 1000px;">
                <div class="modal-header">
                    <h3 id="viewerTitle">Document Viewer</h3>
                    <button class="btn-close" onclick="closeDocumentViewer()">×</button>
                </div>
                <div class="modal-body" style="padding: 0; height: 70vh; overflow: auto;">
                    <div id="viewerContent"></div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="closeDocumentViewer()">Close</button>
                    <button class="btn btn-primary" id="downloadViewerDoc">Download</button>
                </div>
            </div>
        </div>
    `;

  // Add to body if not exists
  if (!document.getElementById("documentViewerModal")) {
    document.body.insertAdjacentHTML("beforeend", viewerHTML);
  }
}

// Open document viewer
async function viewDocument(documentId) {
  createDocumentViewer();

  try {
    // Get document details
    const response = await fetch(
      `http://localhost:5000/api/documents/${documentId}`,
    );
    const result = await response.json();

    if (!result.success) {
      showToast("Failed to load document", "error");
      return;
    }

    const doc = result.data;
    const modal = document.getElementById("documentViewerModal");
    const viewerContent = document.getElementById("viewerContent");
    const viewerTitle = document.getElementById("viewerTitle");
    const downloadBtn = document.getElementById("downloadViewerDoc");

    viewerTitle.textContent = doc.filename;

    // Set download button
    downloadBtn.onclick = () => downloadDocument(documentId);

    // Render based on file type
    if (doc.fileType === "pdf") {
      viewerContent.innerHTML = `
                <iframe 
                    src="http://localhost:5000/api/documents/${documentId}/download" 
                    style="width: 100%; height: 70vh; border: none;"
                    title="${doc.filename}">
                </iframe>
            `;
    } else if (["jpg", "jpeg", "png"].includes(doc.fileType)) {
      viewerContent.innerHTML = `
                <div style="text-align: center; padding: var(--space-4);">
                    <img 
                        src="http://localhost:5000/api/documents/${documentId}/download" 
                        alt="${doc.filename}"
                        style="max-width: 100%; max-height: 65vh; object-fit: contain;">
                </div>
            `;
    } else {
      viewerContent.innerHTML = `
                <div style="text-align: center; padding: var(--space-8);">
                    <div style="font-size: 4rem; margin-bottom: var(--space-4);">📄</div>
                    <h3>${doc.filename}</h3>
                    <p style="color: var(--text-secondary); margin: var(--space-4) 0;">
                        Preview not available for this file type
                    </p>
                    <button class="btn btn-primary" onclick="downloadDocument(${documentId})">
                        Download to View
                    </button>
                </div>
            `;
    }

    modal.style.display = "flex";
  } catch (error) {
    console.error("Error viewing document:", error);
    showToast("Failed to load document", "error");
  }
}

// Close document viewer
function closeDocumentViewer() {
  const modal = document.getElementById("documentViewerModal");
  if (modal) {
    modal.style.display = "none";
  }
}

// Modal styles (add to your CSS)
const modalStyles = `
<style>
.modal {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
}

.modal-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(4px);
}

.modal-content {
    position: relative;
    background: white;
    border-radius: var(--radius-2xl);
    box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    z-index: 10000;
    display: flex;
    flex-direction: column;
}

.modal-header {
    padding: var(--space-6);
    border-bottom: 1px solid var(--gray-200);
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.modal-header h3 {
    margin: 0;
    font-size: var(--text-xl);
}

.btn-close {
    background: none;
    border: none;
    font-size: 2rem;
    cursor: pointer;
    color: var(--text-secondary);
    line-height: 1;
    padding: 0;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: var(--radius-lg);
    transition: all var(--transition-base);
}

.btn-close:hover {
    background: var(--gray-100);
    color: var(--text-primary);
}

.modal-body {
    flex: 1;
    overflow: auto;
}

.modal-footer {
    padding: var(--space-6);
    border-top: 1px solid var(--gray-200);
    display: flex;
    gap: var(--space-3);
    justify-content: flex-end;
}
</style>
`;

// Add styles to document
if (!document.getElementById("documentViewerStyles")) {
  document.head.insertAdjacentHTML(
    "beforeend",
    `<div id="documentViewerStyles">${modalStyles}</div>`,
  );
}
