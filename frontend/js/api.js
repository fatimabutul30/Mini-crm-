const API_URL = 'http://localhost:5000/api';

const apiRequest = async (endpoint, options = {}) => {
  const token = localStorage.getItem('crm_token');
  
  // Set default headers
  const headers = {
    ...options.headers,
  };

  // Add token if exists
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Handle body JSON stringification
  if (options.body && typeof options.body === 'object' && !(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
    });

    // Automatically handle 401 Unauthorized redirect to login page
    // Exclude landing page (index.html or root '/') and login.html from redirecting
    const isPublicPage = window.location.pathname === '/' || 
                         window.location.pathname.endsWith('index.html') || 
                         window.location.pathname.endsWith('login.html');

    if (response.status === 401 && !isPublicPage) {
      localStorage.removeItem('crm_token');
      localStorage.removeItem('crm_user');
      window.location.href = '/login.html';
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
};

// Toast Notifications Helper
const showToast = (message, type = 'info') => {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = 'ℹ️';
  if (type === 'success') icon = '✅';
  if (type === 'error') icon = '❌';

  toast.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <span class="toast-message">${message}</span>
  `;

  container.appendChild(toast);

  // Trigger animation
  setTimeout(() => toast.classList.add('active'), 10);

  // Remove toast after 4 seconds
  setTimeout(() => {
    toast.classList.remove('active');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
};

// Loading Indicator Helper
const toggleLoader = (overlayId, show = true) => {
  const overlay = document.getElementById(overlayId);
  if (!overlay) return;
  if (show) {
    overlay.classList.add('active');
  } else {
    overlay.classList.remove('active');
  }
};
