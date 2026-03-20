// API Call Helper
const apiCall = (method, endpoint, payload = null) => {
  const options = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  if (payload) options.body = JSON.stringify(payload);
  return fetch(endpoint, options).then(r => r.json());
};

// Toast Notifications
const showToast = (msg, type = 'success') => {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = msg;
  container.appendChild(toast);
  setTimeout(() => toast.classList.add('visible'), 10);
  setTimeout(() => {
    toast.classList.remove('visible');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
};

// Update Stats
const updateStats = (accounts, history) => {
  const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
  document.getElementById('stat-accounts').textContent = accounts.length;
  document.getElementById('stat-balance').textContent = `₹${totalBalance.toFixed(2)}`;
  document.getElementById('stat-transactions').textContent = history.length;
  document.getElementById('stat-status').textContent = accounts.length > 0 ? 'Active' : 'No Accounts';
};

// Load Accounts
const loadAccounts = async () => {
  try {
    const res = await apiCall('GET', '/api/accounts');
    if (!res.success) throw new Error(res.message);

    const accounts = res.accounts || (res.data && res.data.accounts) || res.data || [];

    if (!Array.isArray(accounts)) {
      showToast('Account data format error', 'error');
      return;
    }

    renderAccountsTable(accounts);
    populateSelects(accounts);
    window.currentAccounts = accounts;
    updateStats(accounts, window.currentHistory || []);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Load History
const loadHistory = async () => {
  try {
    const res = await apiCall('GET', '/api/history');
    if (!res.success) throw new Error(res.message);

    const history = res.history || (res.data && res.data.history) || res.data || [];

    if (!Array.isArray(history)) {
      showToast('History data format error', 'error');
      return;
    }

    window.currentHistory = history;
    renderHistoryTable(history);
    updateStats(window.currentAccounts || [], history);
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Render Accounts Table
const renderAccountsTable = (accounts) => {
  window.currentAccounts = accounts;
  const tbody = document.getElementById('accounts-tbody');
  
  if (accounts.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-row">No accounts yet. Create one to get started.</td></tr>';
    return;
  }

  tbody.innerHTML = accounts.map(acc => `
    <tr>
      <td><strong>${acc.id}</strong></td>
      <td>${acc.name}</td>
      <td style="color: #10b981; font-weight: 600;">₹${acc.balance.toFixed(2)}</td>
      <td>${new Date(acc.createdAt || acc.date).toLocaleDateString()}</td>
      <td><span style="background: #10b981; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">Active</span></td>
      <td><button class="delete-btn" onclick="deleteAccount('${acc.id}')"><i class="fas fa-trash"></i> Delete</button></td>
    </tr>
  `).join('');
};

// Render History Table
const renderHistoryTable = (history) => {
  const tbody = document.getElementById('history-tbody');
  
  if (history.length === 0) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">No transactions yet.</td></tr>';
    return;
  }

  tbody.innerHTML = history.slice(0, 20).map(txn => `
    <tr>
      <td>${new Date(txn.date).toLocaleString()}</td>
      <td><strong>${txn.type.toUpperCase()}</strong></td>
      <td>${txn.name || 'N/A'}</td>
      <td style="color: ${txn.type === 'withdraw' ? '#ef4444' : '#10b981'}; font-weight: 600;">₹${(txn.amount || 0).toFixed(2)}</td>
      <td><span style="background: #58a6ff; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px;">Completed</span></td>
    </tr>
  `).join('');
};

// Populate Dropdowns
const populateSelects = (accounts) => {
  const selectIds = ['deposit-account-id', 'withdraw-account-id', 'balance-account-id'];
  selectIds.forEach(id => {
    const select = document.getElementById(id);
    select.innerHTML = '<option value="">-- Select Account --</option>';
    accounts.forEach(acc => {
      const opt = document.createElement('option');
      opt.value = acc.id;
      opt.textContent = `${acc.name} (ID: ${acc.id}) - Balance: ₹${acc.balance.toFixed(2)}`;
      select.appendChild(opt);
    });
  });
};

// Create Account
const createAccount = async () => {
  const name = document.getElementById('create-name').value.trim();
  const balance = parseFloat(document.getElementById('create-balance').value) || 0;

  if (!name) return showToast('Enter customer name', 'error');
  if (balance < 0) return showToast('Balance cannot be negative', 'error');

  try {
    const res = await apiCall('POST', '/api/accounts', { name, balance });
    if (!res.success) throw new Error(res.message);

    showToast('Account created successfully!', 'success');
    document.getElementById('create-name').value = '';
    document.getElementById('create-balance').value = '';
    await loadAccounts();
    await loadHistory();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Deposit
const deposit = async () => {
  const accountId = document.getElementById('deposit-account-id').value;
  const amount = parseFloat(document.getElementById('deposit-amount').value);

  if (!accountId) return showToast('Select an account', 'error');
  if (!amount || amount <= 0) return showToast('Enter valid amount', 'error');

  try {
    const res = await apiCall('POST', '/api/accounts/deposit', { accountId, amount });
    if (!res.success) throw new Error(res.message);

    showToast(`₹${amount.toFixed(2)} deposited successfully!`, 'success');
    document.getElementById('deposit-amount').value = '';
    await loadAccounts();
    await loadHistory();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Withdraw
const withdraw = async () => {
  const accountId = document.getElementById('withdraw-account-id').value;
  const amount = parseFloat(document.getElementById('withdraw-amount').value);

  if (!accountId) return showToast('Select an account', 'error');
  if (!amount || amount <= 0) return showToast('Enter valid amount', 'error');

  try {
    const res = await apiCall('POST', '/api/accounts/withdraw', { accountId, amount });
    if (!res.success) throw new Error(res.message);

    showToast(`₹${amount.toFixed(2)} withdrawn successfully!`, 'success');
    document.getElementById('withdraw-amount').value = '';
    await loadAccounts();
    await loadHistory();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Check Balance
const checkBalance = async () => {
  const accountId = document.getElementById('balance-account-id').value;

  if (!accountId) return showToast('Select an account', 'error');

  try {
    const res = await apiCall('GET', `/api/accounts/${accountId}`);
    if (!res.success) throw new Error(res.message);

    const balance = res.data.account.balance.toFixed(2);
    document.getElementById('balance-display').textContent = `Balance: ₹${balance}`;
    showToast(`Balance: ₹${balance}`, 'success');
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Update Info Display
const updateDepositInfo = () => {};
const updateWithdrawInfo = () => {};
const updateBalanceInfo = () => {};

// Delete Account
const deleteAccount = async (id) => {
  if (!confirm('Are you sure? This account will be permanently deleted.')) return;

  try {
    const res = await apiCall('DELETE', `/api/accounts/${id}`);
    if (!res.success) throw new Error(res.message);

    showToast('Account deleted successfully!', 'success');
    await loadAccounts();
    await loadHistory();
  } catch (err) {
    showToast(err.message, 'error');
  }
};

// Navigation Active State Handler
const initializeNavigation = () => {
  const navLinks = document.querySelectorAll('.nav-link');

  // Set Dashboard as active by default
  if (navLinks.length > 0) {
    navLinks[0].closest('.nav-item')?.classList.add('active');
  }

  // Add click handlers to all navigation links
  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();

      // Remove active class from all nav items
      document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
      });

      // Add active class to clicked item
      link.closest('.nav-item')?.classList.add('active');

      // Log navigation action
      const text = link.querySelector('span').textContent;
      console.log('Navigated to:', text);
    });
  });
};

// Mobile Sidebar Toggle
const toggleMobileSidebar = () => {
  const sidebar = document.querySelector('.sidebar');
  sidebar?.classList.toggle('open');
};

// Initialize on Load
window.addEventListener('DOMContentLoaded', () => {
  initializeNavigation();
});