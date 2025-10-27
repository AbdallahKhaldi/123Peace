// ========================================
// M&E Agent - Interactive JavaScript
// ========================================

console.log('M&E Agent initialized');

// ========================================
// Toast Notification System
// ========================================

const Toast = {
  container: null,

  init() {
    if (!this.container) {
      this.container = document.createElement('div');
      this.container.className = 'toast-container';
      document.body.appendChild(this.container);
    }
  },

  show(message, type = 'info', duration = 4000) {
    this.init();

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icon = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ⓘ'
    }[type] || 'ⓘ';

    toast.innerHTML = `
      <span style="font-size: 1.25rem; font-weight: bold;">${icon}</span>
      <span style="flex: 1;">${message}</span>
    `;

    this.container.appendChild(toast);

    // Auto remove
    setTimeout(() => {
      toast.style.animation = 'fadeOut 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);

    // Click to dismiss
    toast.addEventListener('click', () => {
      toast.style.animation = 'fadeOut 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    });
  },

  success(message, duration) {
    this.show(message, 'success', duration);
  },

  error(message, duration) {
    this.show(message, 'error', duration);
  },

  warning(message, duration) {
    this.show(message, 'warning', duration);
  },

  info(message, duration) {
    this.show(message, 'info', duration);
  }
};

// Make Toast available globally
window.Toast = Toast;

// ========================================
// Modal System
// ========================================

const Modal = {
  show(title, body, buttons = []) {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.className = 'modal-overlay';

      const modal = document.createElement('div');
      modal.className = 'modal';

      const header = document.createElement('div');
      header.className = 'modal-header';
      header.innerHTML = `<h3 class="modal-title">${title}</h3>`;

      const bodyEl = document.createElement('div');
      bodyEl.className = 'modal-body';
      bodyEl.innerHTML = body;

      const footer = document.createElement('div');
      footer.className = 'modal-footer';

      buttons.forEach(btn => {
        const button = document.createElement('button');
        button.className = btn.className || 'btn';
        button.textContent = btn.text;
        button.onclick = () => {
          document.body.removeChild(overlay);
          resolve(btn.value);
        };
        footer.appendChild(button);
      });

      modal.appendChild(header);
      modal.appendChild(bodyEl);
      modal.appendChild(footer);
      overlay.appendChild(modal);
      document.body.appendChild(overlay);

      // Close on overlay click
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) {
          document.body.removeChild(overlay);
          resolve(null);
        }
      });
    });
  },

  confirm(title, message) {
    return this.show(title, message, [
      { text: 'Cancel', className: 'btn-secondary', value: false },
      { text: 'Confirm', className: 'btn btn-danger', value: true }
    ]);
  },

  alert(title, message) {
    return this.show(title, message, [
      { text: 'OK', className: 'btn', value: true }
    ]);
  }
};

window.Modal = Modal;

// ========================================
// Delete Confirmation Handler
// ========================================

function confirmDelete(itemType, itemId, itemName) {
  Modal.confirm(
    `Delete ${itemType}?`,
    `Are you sure you want to delete <strong>"${itemName}"</strong>? This action cannot be undone.`
  ).then(confirmed => {
    if (confirmed) {
      deleteItem(itemType, itemId, itemName);
    }
  });
}

function deleteItem(itemType, itemId, itemName) {
  const endpoints = {
    program: `/programs/${itemId}/delete`,
    project: `/projects/${itemId}/delete`,
    event: `/events/${itemId}/delete`,
    form: `/forms/${itemId}/delete`,
    indicator: `/indicators/${itemId}/delete`
  };

  const endpoint = endpoints[itemType];
  if (!endpoint) {
    Toast.error(`Unknown item type: ${itemType}`);
    return;
  }

  showLoading(true);

  fetch(endpoint, {
    method: 'POST',
    headers: {
      'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]')?.content || ''
    }
  })
  .then(response => {
    showLoading(false);
    if (response.ok) {
      Toast.success(`${itemType.charAt(0).toUpperCase() + itemType.slice(1)} deleted successfully`);
      // Reload page after short delay
      setTimeout(() => window.location.reload(), 1000);
    } else {
      Toast.error(`Failed to delete ${itemType}`);
    }
  })
  .catch(error => {
    showLoading(false);
    console.error('Delete error:', error);
    Toast.error(`Error deleting ${itemType}`);
  });
}

window.confirmDelete = confirmDelete;

// ========================================
// Loading Overlay
// ========================================

function showLoading(show = true) {
  let overlay = document.getElementById('loading-overlay');

  if (show && !overlay) {
    overlay = document.createElement('div');
    overlay.id = 'loading-overlay';
    overlay.className = 'loading-overlay';
    overlay.innerHTML = '<div class="loading-spinner"></div>';
    document.body.appendChild(overlay);
  } else if (!show && overlay) {
    overlay.remove();
  }
}

window.showLoading = showLoading;

// ========================================
// Form Validation
// ========================================

function validateForm(form) {
  const inputs = form.querySelectorAll('input[required], select[required], textarea[required]');
  let isValid = true;

  inputs.forEach(input => {
    if (!input.value.trim()) {
      isValid = false;
      input.style.borderColor = 'var(--error)';

      // Remove error styling on input
      input.addEventListener('input', () => {
        input.style.borderColor = '';
      }, { once: true });
    }
  });

  if (!isValid) {
    Toast.warning('Please fill in all required fields');
  }

  return isValid;
}

// Add validation to all forms
document.addEventListener('DOMContentLoaded', () => {
  const forms = document.querySelectorAll('form');
  forms.forEach(form => {
    form.addEventListener('submit', (e) => {
      if (!validateForm(form)) {
        e.preventDefault();
      }
    });
  });
});

// ========================================
// Password Strength Indicator
// ========================================

function checkPasswordStrength(password) {
  const requirements = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /\d/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password)
  };

  const score = Object.values(requirements).filter(Boolean).length;

  const strength = {
    0: { label: 'Very Weak', color: '#ef4444' },
    1: { label: 'Weak', color: '#f59e0b' },
    2: { label: 'Fair', color: '#f59e0b' },
    3: { label: 'Good', color: '#22c55e' },
    4: { label: 'Strong', color: '#22c55e' },
    5: { label: 'Very Strong', color: '#22c55e' }
  };

  return { requirements, score, ...strength[score] };
}

function createPasswordStrengthIndicator(passwordInput) {
  const indicator = document.createElement('div');
  indicator.style.marginTop = '8px';
  indicator.innerHTML = `
    <div style="display: flex; gap: 4px; margin-bottom: 4px;">
      <div class="strength-bar" style="flex: 1; height: 4px; background: var(--border); border-radius: 2px;"></div>
      <div class="strength-bar" style="flex: 1; height: 4px; background: var(--border); border-radius: 2px;"></div>
      <div class="strength-bar" style="flex: 1; height: 4px; background: var(--border); border-radius: 2px;"></div>
      <div class="strength-bar" style="flex: 1; height: 4px; background: var(--border); border-radius: 2px;"></div>
      <div class="strength-bar" style="flex: 1; height: 4px; background: var(--border); border-radius: 2px;"></div>
    </div>
    <div class="strength-label" style="font-size: 0.75rem; color: var(--text-muted);"></div>
    <ul class="strength-requirements" style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px; padding-left: 20px;">
      <li data-req="length">At least 8 characters</li>
      <li data-req="uppercase">One uppercase letter</li>
      <li data-req="lowercase">One lowercase letter</li>
      <li data-req="number">One number</li>
      <li data-req="special">One special character</li>
    </ul>
  `;

  passwordInput.parentNode.appendChild(indicator);

  passwordInput.addEventListener('input', () => {
    const result = checkPasswordStrength(passwordInput.value);
    const bars = indicator.querySelectorAll('.strength-bar');
    const label = indicator.querySelector('.strength-label');
    const requirements = indicator.querySelectorAll('.strength-requirements li');

    // Update bars
    bars.forEach((bar, index) => {
      if (index < result.score) {
        bar.style.background = result.color;
      } else {
        bar.style.background = 'var(--border)';
      }
    });

    // Update label
    label.textContent = result.label;
    label.style.color = result.color;

    // Update requirements
    requirements.forEach(req => {
      const reqType = req.dataset.req;
      if (result.requirements[reqType]) {
        req.style.color = 'var(--success)';
        req.style.textDecoration = 'line-through';
      } else {
        req.style.color = 'var(--text-muted)';
        req.style.textDecoration = 'none';
      }
    });
  });
}

// Initialize password strength indicators
document.addEventListener('DOMContentLoaded', () => {
  const passwordInputs = document.querySelectorAll('input[type="password"][name="password"]');
  passwordInputs.forEach(createPasswordStrengthIndicator);
});

// ========================================
// Search Functionality
// ========================================

function initSearch() {
  const searchInput = document.querySelector('.search-input');
  if (!searchInput) return;

  const searchableElements = document.querySelectorAll('[data-searchable]');

  searchInput.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();

    searchableElements.forEach(element => {
      const text = element.textContent.toLowerCase();
      const match = text.includes(query);
      element.style.display = match ? '' : 'none';
    });
  });
}

document.addEventListener('DOMContentLoaded', initSearch);

// ========================================
// Active Navigation Highlight
// ========================================

function highlightActiveNav() {
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll('nav a');

  navLinks.forEach(link => {
    if (link.getAttribute('href') === currentPath) {
      link.classList.add('active');
    }
  });
}

document.addEventListener('DOMContentLoaded', highlightActiveNav);

// ========================================
// Auto-resize Textareas
// ========================================

function autoResizeTextarea(textarea) {
  textarea.style.height = 'auto';
  textarea.style.height = textarea.scrollHeight + 'px';
}

document.addEventListener('DOMContentLoaded', () => {
  const textareas = document.querySelectorAll('textarea[data-auto-resize]');
  textareas.forEach(textarea => {
    textarea.addEventListener('input', () => autoResizeTextarea(textarea));
    autoResizeTextarea(textarea); // Initial resize
  });
});

// ========================================
// Keyboard Shortcuts
// ========================================

document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + K: Focus search
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault();
    const searchInput = document.querySelector('.search-input');
    if (searchInput) searchInput.focus();
  }

  // Escape: Close modals
  if (e.key === 'Escape') {
    const modal = document.querySelector('.modal-overlay');
    if (modal) modal.remove();
  }
});

// ========================================
// Smooth Scroll
// ========================================

document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
});

// ========================================
// Copy to Clipboard
// ========================================

function copyToClipboard(text, successMessage = 'Copied to clipboard!') {
  navigator.clipboard.writeText(text).then(() => {
    Toast.success(successMessage);
  }).catch(() => {
    Toast.error('Failed to copy');
  });
}

window.copyToClipboard = copyToClipboard;

// ========================================
// Debounce Utility
// ========================================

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

window.debounce = debounce;

// ========================================
// Export Data as CSV
// ========================================

function exportTableToCSV(tableId, filename = 'export.csv') {
  const table = document.getElementById(tableId) || document.querySelector('table');
  if (!table) {
    Toast.error('No table found to export');
    return;
  }

  const rows = table.querySelectorAll('tr');
  const csv = [];

  rows.forEach(row => {
    const cols = row.querySelectorAll('td, th');
    const rowData = Array.from(cols).map(col => {
      const text = col.textContent.trim();
      // Escape quotes and wrap in quotes if contains comma
      return text.includes(',') ? `"${text.replace(/"/g, '""')}"` : text;
    });
    csv.push(rowData.join(','));
  });

  const csvContent = csv.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  Toast.success('Table exported successfully');
}

window.exportTableToCSV = exportTableToCSV;

// ========================================
// Initialize Everything
// ========================================

console.log('M&E Agent JavaScript loaded successfully');
