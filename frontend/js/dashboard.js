document.addEventListener('DOMContentLoaded', () => {
  // --- AUTH CHECK ---
  const token = localStorage.getItem('crm_token');
  const cachedUser = localStorage.getItem('crm_user');

  if (!token) {
    window.location.href = '/login.html';
    return;
  }

  // Set initial admin UI values from cache if available
  if (cachedUser) {
    const user = JSON.parse(cachedUser);
    document.getElementById('admin-username').textContent = user.username;
    document.getElementById('admin-welcome').textContent = user.username;
    document.getElementById('admin-avatar').textContent = user.username.substring(0, 2).toUpperCase();
  }

  // Verify token validity by calling /auth/me
  const verifyAuth = async () => {
    try {
      const response = await apiRequest('/auth/me');
      if (response && response.success) {
        document.getElementById('admin-username').textContent = response.user.username;
        document.getElementById('admin-welcome').textContent = response.user.username;
        document.getElementById('admin-avatar').textContent = response.user.username.substring(0, 2).toUpperCase();
      }
    } catch (err) {
      console.error('Session validation failed:', err);
      // apiRequest helper automatically handles redirect on 401,
      // but in case of other errors (e.g. network failure), we log it.
    }
  };

  verifyAuth();

  // --- STATE ---
  let leadsData = [];
  const filters = {
    search: '',
    status: 'All',
    sort: 'desc'
  };

  // --- DOM ELEMENTS ---
  const searchInput = document.getElementById('search-input');
  const statusFilter = document.getElementById('status-filter');
  const sortSelect = document.getElementById('sort-select');
  const clearFiltersBtn = document.getElementById('clear-filters-btn');
  const leadsTableBody = document.getElementById('leads-table-body');
  const leadsCountLbl = document.getElementById('leads-count-lbl');
  const tableEmpty = document.getElementById('table-empty');
  
  // Dashboard card fields
  const statTotalVal = document.getElementById('stat-total-val');
  const statNewVal = document.getElementById('stat-new-val');
  const statContactedVal = document.getElementById('stat-contacted-val');
  const statConvertedVal = document.getElementById('stat-converted-val');

  // --- FETCH & RENDER LEADS ---
  const fetchLeads = async () => {
    try {
      toggleLoader('dashboard-loading', true);
      
      // Build query string
      const params = new URLSearchParams();
      if (filters.search) params.append('search', filters.search);
      if (filters.status && filters.status !== 'All') params.append('status', filters.status);
      if (filters.sort) params.append('sort', filters.sort);

      const response = await apiRequest(`/leads?${params.toString()}`);
      
      if (response && response.success) {
        leadsData = response.leads;
        
        // Update stats
        statTotalVal.textContent = response.stats.total;
        statNewVal.textContent = response.stats.new;
        statContactedVal.textContent = response.stats.contacted;
        statConvertedVal.textContent = response.stats.converted;
        
        renderLeadsTable();
      }
    } catch (err) {
      showToast(err.message || 'Failed to fetch leads.', 'error');
    } finally {
      toggleLoader('dashboard-loading', false);
    }
  };

  const renderLeadsTable = () => {
    leadsTableBody.innerHTML = '';
    
    if (leadsData.length === 0) {
      tableEmpty.style.display = 'block';
      leadsCountLbl.textContent = 'Showing 0 leads';
      return;
    }

    tableEmpty.style.display = 'none';
    leadsCountLbl.textContent = `Showing ${leadsData.length} lead${leadsData.length > 1 ? 's' : ''}`;

    leadsData.forEach(lead => {
      const tr = document.createElement('tr');
      
      // Date formatting
      const date = new Date(lead.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });

      // Status Badge mapping
      let badgeClass = 'badge-new';
      if (lead.status === 'Contacted') badgeClass = 'badge-contacted';
      if (lead.status === 'Converted') badgeClass = 'badge-converted';

      // Notes preview (shorten if too long)
      const notesPreview = lead.notes 
        ? (lead.notes.length > 30 ? lead.notes.substring(0, 30) + '...' : lead.notes)
        : '-';

      tr.innerHTML = `
        <td class="lead-name-col">${escapeHtml(lead.name)}</td>
        <td class="lead-email-col">${escapeHtml(lead.email)}</td>
        <td>${lead.phone ? escapeHtml(lead.phone) : '-'}</td>
        <td><span style="font-size: 0.85rem; color: var(--text-muted);">${escapeHtml(lead.source)}</span></td>
        <td><span class="badge ${badgeClass}">${lead.status}</span></td>
        <td style="max-width: 150px; text-overflow: ellipsis; overflow: hidden; white-space: nowrap;" title="${escapeHtml(lead.notes || '')}">${escapeHtml(notesPreview)}</td>
        <td>${date}</td>
        <td>
          <div class="action-buttons-cell">
            <button class="btn-icon" title="View & Follow up" onclick="openDetailsModal('${lead.id}')">👁️</button>
            <button class="btn-icon" title="Edit Lead" onclick="openEditModal('${lead.id}')">✏️</button>
            <button class="btn-icon btn-icon-danger" title="Delete Lead" onclick="deleteLeadHandler('${lead.id}')">🗑️</button>
          </div>
        </td>
      `;

      leadsTableBody.appendChild(tr);
    });
  };

  // --- FILTER EVENT LISTENERS ---
  
  // Debounce helper for search input
  let debounceTimeout;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      filters.search = e.target.value.trim();
      fetchLeads();
    }, 300);
  });

  statusFilter.addEventListener('change', (e) => {
    filters.status = e.target.value;
    fetchLeads();
  });

  sortSelect.addEventListener('change', (e) => {
    filters.sort = e.target.value;
    fetchLeads();
  });

  clearFiltersBtn.addEventListener('click', () => {
    searchInput.value = '';
    statusFilter.value = 'All';
    sortSelect.value = 'desc';
    
    filters.search = '';
    filters.status = 'All';
    filters.sort = 'desc';
    
    fetchLeads();
    showToast('Filters cleared', 'info');
  });

  // --- ADD LEAD FORM SUBMISSION ---
  const addLeadForm = document.getElementById('add-lead-form');
  addLeadForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nameInput = document.getElementById('add-name');
    const emailInput = document.getElementById('add-email');
    const phoneInput = document.getElementById('add-phone');
    const sourceInput = document.getElementById('add-source');
    const statusInput = document.getElementById('add-status');
    const notesInput = document.getElementById('add-notes');

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const phone = phoneInput.value.trim();
    const source = sourceInput.value.trim();
    const status = statusInput.value;
    const notes = notesInput.value.trim();

    if (!name) {
      showToast('Name is required', 'error');
      nameInput.focus();
      return;
    }

    if (!email) {
      showToast('Email is required', 'error');
      emailInput.focus();
      return;
    }

    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      showToast('Invalid email address format', 'error');
      emailInput.focus();
      return;
    }

    try {
      toggleLoader('dashboard-loading', true);
      const payload = { name, email, phone, status, notes };
      if (source) payload.source = source; // Backend defaults if omitted

      const response = await apiRequest('/leads', {
        method: 'POST',
        body: payload
      });

      if (response && response.success) {
        showToast('Lead created successfully!', 'success');
        closeModal('add-modal');
        addLeadForm.reset();
        fetchLeads();
      }
    } catch (err) {
      showToast(err.message || 'Failed to create lead', 'error');
    } finally {
      toggleLoader('dashboard-loading', false);
    }
  });

  // --- EDIT LEAD FORM SUBMISSION ---
  const editLeadForm = document.getElementById('edit-lead-form');
  editLeadForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = document.getElementById('edit-id').value;
    const nameInput = document.getElementById('edit-name');
    const emailInput = document.getElementById('edit-email');
    const phoneInput = document.getElementById('edit-phone');
    const sourceInput = document.getElementById('edit-source');
    const statusInput = document.getElementById('edit-status');
    const notesInput = document.getElementById('edit-notes');

    const name = nameInput.value.trim();
    const email = emailInput.value.trim();
    const phone = phoneInput.value.trim();
    const source = sourceInput.value.trim();
    const status = statusInput.value;
    const notes = notesInput.value.trim();

    if (!name) {
      showToast('Name is required', 'error');
      nameInput.focus();
      return;
    }

    if (!email) {
      showToast('Email is required', 'error');
      emailInput.focus();
      return;
    }

    try {
      toggleLoader('dashboard-loading', true);
      const response = await apiRequest(`/leads/${id}`, {
        method: 'PUT',
        body: { name, email, phone, source, status, notes }
      });

      if (response && response.success) {
        showToast('Lead details updated!', 'success');
        closeModal('edit-modal');
        fetchLeads();
      }
    } catch (err) {
      showToast(err.message || 'Failed to save changes', 'error');
    } finally {
      toggleLoader('dashboard-loading', false);
    }
  });

  // --- FOLLOW UP ACTIONS LOG SUBMISSION (Inside Details Modal) ---
  const detailsFollowForm = document.getElementById('details-follow-form');
  detailsFollowForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = document.getElementById('view-id').value;
    const status = document.getElementById('view-update-status').value;
    const notes = document.getElementById('view-update-notes').value.trim();

    try {
      toggleLoader('dashboard-loading', true);
      const response = await apiRequest(`/leads/${id}`, {
        method: 'PUT',
        body: { status, notes }
      });

      if (response && response.success) {
        showToast('Lead status and notes updated!', 'success');
        
        // Re-populate modal detail view with the fresh response data
        const lead = response.lead;
        document.getElementById('view-status-badge').className = `badge badge-${lead.status.toLowerCase()}`;
        document.getElementById('view-status-badge').textContent = lead.status;
        document.getElementById('view-updated').textContent = new Date(lead.updatedAt).toLocaleString();
        
        // Clear notes field or leave the value as it is updated
        fetchLeads();
      }
    } catch (err) {
      showToast(err.message || 'Failed to update follow-up logs', 'error');
    } finally {
      toggleLoader('dashboard-loading', false);
    }
  });

  // --- BUTTON CLICKS (MODAL TRIGGERS) ---
  
  // Add Lead Modal trigger
  document.getElementById('open-add-modal-btn').addEventListener('click', () => {
    openModal('add-modal');
  });

  // Sidebar Mobile Toggle
  const sidebar = document.getElementById('sidebar');
  document.getElementById('toggle-sidebar-btn').addEventListener('click', () => {
    sidebar.classList.toggle('active');
  });

  // Logout Trigger
  document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
    showToast('Logging out... Goodbye!', 'info');
    setTimeout(() => {
      window.location.href = '/login.html';
    }, 1000);
  });

  // --- EXPOSE MODAL FUNCTIONS ON WINDOW OBJECT FOR DYNAMIC TABLE CLICKING ---
  
  window.openDetailsModal = async (id) => {
    const lead = leadsData.find(item => item.id === id);
    if (!lead) return;

    document.getElementById('view-id').value = lead.id;
    document.getElementById('view-name').textContent = lead.name;
    document.getElementById('view-email').textContent = lead.email;
    document.getElementById('view-phone').textContent = lead.phone || '-';
    document.getElementById('view-source').textContent = lead.source;
    document.getElementById('view-created').textContent = new Date(lead.createdAt).toLocaleString();
    document.getElementById('view-updated').textContent = new Date(lead.updatedAt).toLocaleString();
    
    // Set Status Badge
    const statusBadge = document.getElementById('view-status-badge');
    statusBadge.className = `badge badge-${lead.status.toLowerCase()}`;
    statusBadge.textContent = lead.status;

    // Follow-up Form items
    document.getElementById('view-update-status').value = lead.status;
    document.getElementById('view-update-notes').value = lead.notes || '';

    openModal('details-modal');
  };

  window.openEditModal = (id) => {
    const lead = leadsData.find(item => item.id === id);
    if (!lead) return;

    document.getElementById('edit-id').value = lead.id;
    document.getElementById('edit-name').value = lead.name;
    document.getElementById('edit-email').value = lead.email;
    document.getElementById('edit-phone').value = lead.phone || '';
    document.getElementById('edit-source').value = lead.source || '';
    document.getElementById('edit-status').value = lead.status;
    document.getElementById('edit-notes').value = lead.notes || '';

    openModal('edit-modal');
  };

  window.deleteLeadHandler = async (id) => {
    const lead = leadsData.find(item => item.id === id);
    if (!lead) return;

    const confirmDelete = confirm(`Are you sure you want to permanently delete lead: "${lead.name}"?`);
    if (!confirmDelete) return;

    try {
      toggleLoader('dashboard-loading', true);
      const response = await apiRequest(`/leads/${id}`, {
        method: 'DELETE'
      });

      if (response && response.success) {
        showToast('Lead successfully deleted', 'success');
        fetchLeads();
      }
    } catch (err) {
      showToast(err.message || 'Failed to delete lead', 'error');
    } finally {
      toggleLoader('dashboard-loading', false);
    }
  };

  // --- INITIALIZE DATA LOAD ---
  fetchLeads();
});

// --- GLOBAL MODAL CONTROLLERS ---
function openModal(modalId) {
  document.getElementById(modalId).classList.add('active');
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove('active');
}

// --- SECURE HTML ENCODING PREVENTS XSS ---
function escapeHtml(unsafe) {
  if (!unsafe) return '';
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
