// ===================================
// MAIN JAVASCRIPT UTILITIES
// ===================================

// Toast Notification System
function showToast(message, type = "info") {
  // Remove existing toast if any
  const existingToast = document.querySelector(".toast");
  if (existingToast) {
    existingToast.remove();
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  const icon =
    {
      success: "✓",
      error: "✕",
      warning: "⚠",
      info: "ℹ",
    }[type] || "ℹ";

  toast.innerHTML = `
        <span style="font-size: 1.5rem;">${icon}</span>
        <span>${message}</span>
    `;

  document.body.appendChild(toast);

  // Auto remove after 3 seconds
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Modal Controls
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.style.display = "flex";
    document.body.style.overflow = "hidden";
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.style.display = "none";
    document.body.style.overflow = "auto";
  }
}

// Close modal when clicking outside
document.addEventListener("click", function (e) {
  if (e.target.classList.contains("modal-overlay")) {
    e.target.style.display = "none";
    document.body.style.overflow = "auto";
  }
});

// Sidebar Toggle
function toggleSidebar() {
  const sidebar = document.querySelector(".sidebar");
  if (sidebar) {
    sidebar.classList.toggle("collapsed");
  }
}

// Date Formatting
function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '-';
  
  const options = { year: "numeric", month: "short", day: "numeric" };
  return date.toLocaleDateString("en-US", options);
}

function formatDateTime(dateString) {
  const date = new Date(dateString);
  const options = {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  };
  return date.toLocaleDateString("en-US", options);
}

// Currency Formatting
function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  }).format(amount);
}

// Number Formatting
function formatNumber(num) {
  return new Intl.NumberFormat("en-IN").format(num);
}

// Get loan icon
function getLoanIcon(loanType) {
    const icons = {
        'Personal Loan': '💰',
        'Home Loan': '🏠',
        'Auto Loan': '🚗',
        'Business Loan': '💼',
        'Education Loan': '🎓'
    };
    return icons[loanType] || '📋';
}

// Percentage Formatting
function formatPercent(value, decimals = 2) {
  return `${value.toFixed(decimals)}%`;
}

// Loading State
function showLoading(elementId) {
  const element = document.getElementById(elementId);
  if (element) {
    element.innerHTML = '<div class="loader" style="margin: 2rem auto;"></div>';
  }
}

function hideLoading(elementId) {
  const element = document.getElementById(elementId);
  if (element) {
    element.innerHTML = "";
  }
}

// Debounce Function (for search inputs)
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Copy to Clipboard
function copyToClipboard(text) {
  navigator.clipboard
    .writeText(text)
    .then(() => {
      showToast("Copied to clipboard!", "success");
    })
    .catch(() => {
      showToast("Failed to copy", "error");
    });
}

// Generate Random ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Smooth Scroll
function smoothScroll(targetId) {
  const element = document.getElementById(targetId);
  if (element) {
    element.scrollIntoView({ behavior: "smooth" });
  }
}

// Check if element is in viewport
function isInViewport(element) {
  const rect = element.getBoundingClientRect();
  return (
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <=
      (window.innerHeight || document.documentElement.clientHeight) &&
    rect.right <= (window.innerWidth || document.documentElement.clientWidth)
  );
}

// Animate on scroll
function animateOnScroll() {
  const elements = document.querySelectorAll(".animate-on-scroll");
  elements.forEach((element) => {
    if (isInViewport(element)) {
      element.classList.add("animate-fade-in");
    }
  });
}

// Initialize on scroll animation
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    window.addEventListener("scroll", debounce(animateOnScroll, 100));
    animateOnScroll(); // Initial check
  });
} else {
  window.addEventListener("scroll", debounce(animateOnScroll, 100));
  animateOnScroll();
}

// Table Sorting
function sortTable(tableId, columnIndex, ascending = true) {
  const table = document.getElementById(tableId);
  const tbody = table.querySelector("tbody");
  const rows = Array.from(tbody.querySelectorAll("tr"));

  rows.sort((a, b) => {
    const aValue = a.cells[columnIndex].textContent.trim();
    const bValue = b.cells[columnIndex].textContent.trim();

    // Try to parse as number
    const aNum = parseFloat(aValue.replace(/[^0-9.-]+/g, ""));
    const bNum = parseFloat(bValue.replace(/[^0-9.-]+/g, ""));

    if (!isNaN(aNum) && !isNaN(bNum)) {
      return ascending ? aNum - bNum : bNum - aNum;
    }

    // String comparison
    return ascending
      ? aValue.localeCompare(bValue)
      : bValue.localeCompare(aValue);
  });

  // Re-append sorted rows
  rows.forEach((row) => tbody.appendChild(row));
}

// Pagination Helper
function paginate(items, page = 1, perPage = 10) {
  const offset = (page - 1) * perPage;
  const paginatedItems = items.slice(offset, offset + perPage);
  const totalPages = Math.ceil(items.length / perPage);

  return {
    page,
    perPage,
    total: items.length,
    totalPages,
    data: paginatedItems,
  };
}

// Form Serialization
function serializeForm(formId) {
  const form = document.getElementById(formId);
  const formData = new FormData(form);
  const data = {};

  for (let [key, value] of formData.entries()) {
    // Handle multiple values (checkboxes)
    if (data[key]) {
      if (Array.isArray(data[key])) {
        data[key].push(value);
      } else {
        data[key] = [data[key], value];
      }
    } else {
      data[key] = value;
    }
  }

  return data;
}

// Local Storage Helpers
const storage = {
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error("Error saving to localStorage:", e);
      return false;
    }
  },

  get(key, defaultValue = null) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
      console.error("Error reading from localStorage:", e);
      return defaultValue;
    }
  },

  remove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      console.error("Error removing from localStorage:", e);
      return false;
    }
  },

  clear() {
    try {
      localStorage.clear();
      return true;
    } catch (e) {
      console.error("Error clearing localStorage:", e);
      return false;
    }
  },
};

// Expose storage globally
window.storage = storage;

// Export for use in other scripts
window.utils = {
  showToast,
  openModal,
  closeModal,
  toggleSidebar,
  formatDate,
  formatDateTime,
  formatCurrency,
  formatNumber,
  getLoanIcon,
  formatPercent,
  showLoading,
  hideLoading,
  debounce,
  copyToClipboard,
  generateId,
  smoothScroll,
  sortTable,
  paginate,
  serializeForm,
  storage,
};

console.log("HopeLend utilities loaded successfully");
