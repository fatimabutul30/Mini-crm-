document.addEventListener('DOMContentLoaded', () => {
  // Check if token exists, redirect to dashboard automatically
  if (localStorage.getItem('crm_token')) {
   window.location.href = './dashboard.html';
    return;
  }

  const loginForm = document.getElementById('login-form');
  if (!loginForm) return;

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    // Validation
    if (!username) {
      showToast('Please enter your username', 'error');
      usernameInput.focus();
      return;
    }

    if (!password) {
      showToast('Please enter your password', 'error');
      passwordInput.focus();
      return;
    }

    try {
      toggleLoader('login-loading', true);

      const response = await apiRequest('/auth/login', {
        method: 'POST',
        body: {
          username,
          password
        }
      });

      if (response && response.success) {
        showToast('Access Granted! Redirecting...', 'success');
        localStorage.setItem('crm_token', response.token);
        localStorage.setItem('crm_user', JSON.stringify(response.user));
        
        // Redirect after a short pause for the toast animation to finish
        setTimeout(() => {
          window.location.href = '/dashboard.html';
        }, 1000);
      }
    } catch (err) {
      showToast(err.message || 'Authentication failed. Check your credentials.', 'error');
    } finally {
      toggleLoader('login-loading', false);
    }
  });
});
