document.addEventListener('DOMContentLoaded', () => {
    // ---- Sidebar & Navigation Logic ----
    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.getElementById('menu-toggle');
    const mainContent = document.querySelector('.main-content');
    const navItems = document.querySelectorAll('.nav-item');
    const contentSections = document.querySelectorAll('.content-section');

    // Toggle Sidebar
    menuToggle.addEventListener('click', () => {
        // Desktop: toggle 'collapsed' class
        // Mobile: toggle 'mobile-open' class
        if (window.innerWidth <= 768) {
            sidebar.classList.toggle('mobile-open');
        } else {
            sidebar.classList.toggle('collapsed');
            mainContent.classList.toggle('expanded');
        }
    });

    // Close sidebar on mobile when clicking outside
    document.addEventListener('click', (e) => {
        if (window.innerWidth <= 768 && 
            !sidebar.contains(e.target) && 
            !menuToggle.contains(e.target)) {
            sidebar.classList.remove('mobile-open');
        }
    });

    // Navigation Tabs
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            
            // Remove active from all items
            navItems.forEach(nav => nav.classList.remove('active'));
            contentSections.forEach(section => section.classList.remove('active'));
            
            // Add active to clicked and target section
            item.classList.add('active');
            const targetId = item.getAttribute('data-target');
            const targetElement = document.getElementById(targetId);
            if (targetElement) targetElement.classList.add('active');

            // Close mobile sidebar on navigation
            if (window.innerWidth <= 768) {
                sidebar.classList.remove('mobile-open');
            }
        });
    });

    // View All Button Router
    const viewAllBtn = document.getElementById('view-all-tx-btn');
    if (viewAllBtn) {
        viewAllBtn.addEventListener('click', () => {
            const txNavItem = Array.from(navItems).find(n => n.getAttribute('data-target') === 'transactions-section');
            if (txNavItem) txNavItem.click();
        });
    }

    // ---- Real API Logic ----

    const formatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    });

    // Helper to generic fetch and handle errors
    async function apiCall(url, method = 'GET', body = null) {
        const options = { method, headers: { 'Content-Type': 'application/json' } };
        if (body) options.body = JSON.stringify(body);
        
        try {
            const res = await fetch(url, options);
            if (!res.ok) {
                const text = await res.text();
                throw new Error(text || res.statusText);
            }
            return await res.json();
        } catch (err) {
            console.error('API Error:', err);
            throw err;
        }
    }

    // Refresh UI Data
    async function loadData() {
        try {
            const accounts = await apiCall('/api/accounts');
            
            // 1. Update Dashboard Stats
            const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
            document.getElementById('total-balance-stat').textContent = formatter.format(totalBalance);
            document.getElementById('total-accounts-stat').textContent = `${accounts.length} Active`;

            // 2. Update Accounts Table
            const tbody = document.querySelector('#accounts-table tbody');
            tbody.innerHTML = '';
            accounts.forEach(acc => {
                const tr = document.createElement('tr');
                const badgeColor = acc.type === 'Current' ? 'badge-warning' : 'badge-info';
                tr.innerHTML = `
                    <td>${acc.name}</td>
                    <td>ACC-${String(acc.id).padStart(4, '0')}</td>
                    <td><span class="badge ${badgeColor}">${acc.type || 'Savings'}</span></td>
                    <td class="balance">${formatter.format(acc.balance)}</td>
                    <td><span class="badge badge-success">Active</span></td>
                `;
                tbody.appendChild(tr);
            });

            // 3. Update Dropdowns
            const depositSelect = document.getElementById('deposit-account');
            const withdrawSelect = document.getElementById('withdraw-account');
            
            depositSelect.innerHTML = '<option value="" disabled selected>Select an account</option>';
            withdrawSelect.innerHTML = '<option value="" disabled selected>Select an account</option>';

            accounts.forEach(acc => {
                const typeLabel = acc.type ? `[${acc.type}]` : '[Savings]';
                const optionHtml = `<option value="${acc.id}">${acc.name} ${typeLabel} (Balance: ${formatter.format(acc.balance)})</option>`;
                depositSelect.innerHTML += optionHtml;
                withdrawSelect.innerHTML += optionHtml;
            });

            // 4. Update Transactions
            const transactions = await apiCall('/api/transactions');
            
            const dashTxList = document.getElementById('dashboard-tx-list');
            const txTableBody = document.getElementById('transactions-table-body');
            
            if (dashTxList) dashTxList.innerHTML = '';
            if (txTableBody) txTableBody.innerHTML = '';

            transactions.forEach((tx, index) => {
                const dateObj = new Date(tx.date);
                const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                const timeStr = dateObj.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
                const isDeposit = tx.type === 'Deposit';
                const sign = isDeposit ? '+' : '-';
                const colorClass = isDeposit ? 'positive' : 'negative';
                const iconClassPart = isDeposit ? 'receive' : 'send';
                const arrowIcon = isDeposit ? 'bx-down-arrow-alt' : 'bx-up-arrow-alt';
                const badgeClass = isDeposit ? 'badge-info' : 'badge-warning';

                // Dashboard max 4 items
                if (dashTxList && index < 4) {
                    dashTxList.innerHTML += `
                        <li class="transaction-item">
                            <div class="tx-info">
                                <div class="tx-icon ${iconClassPart}"><i class='bx ${arrowIcon}'></i></div>
                                <div>
                                    <h4>${tx.accountName} - ${tx.type}</h4>
                                    <small>${dateStr}, ${timeStr}</small>
                                </div>
                            </div>
                            <div class="tx-amount ${colorClass}">${sign}${formatter.format(tx.amount)}</div>
                        </li>
                    `;
                }

                // Full Table
                if (txTableBody) {
                    txTableBody.innerHTML += `
                        <tr>
                            <td>${dateStr}</td>
                            <td>${tx.accountName} - ${tx.type}</td>
                            <td>${tx.id}</td>
                            <td><span class="badge ${badgeClass}">${tx.type}</span></td>
                            <td class="balance ${colorClass}">${sign}${formatter.format(tx.amount)}</td>
                            <td><span class="badge badge-success">${tx.status}</span></td>
                        </tr>
                    `;
                }
            });

            // Update inflow calculation (simple: total deposits this session)
            const inflow = transactions.filter(t => t.type === 'Deposit').reduce((sum, t) => sum + t.amount, 0);
            const inflowStat = document.querySelector('.stat-icon.success + .stat-info .stat-value');
            if (inflowStat) inflowStat.textContent = formatter.format(inflow);

        } catch (error) {
            console.error('Failed to load dashboard data');
        }
    }

    // Create Account
    const createBtn = document.getElementById('create-account-btn');
    const nameInput = document.getElementById('new-account-name');
    const typeInput = document.getElementById('new-account-type');
    
    async function handleCreateAccount() {
        const name = nameInput.value.trim();
        const type = typeInput ? typeInput.value : 'Savings';
        if (!name) return alert('Please enter an account name.');
        
        const originalText = createBtn.innerHTML;
        createBtn.innerHTML = "<i class='bx bx-loader bx-spin'></i>";
        createBtn.disabled = true;

        try {
            await apiCall('/api/accounts', 'POST', { name, type });
            nameInput.value = '';
            await loadData();
        } catch (error) {
            alert('Error creating account: ' + error.message);
        } finally {
            createBtn.innerHTML = originalText;
            createBtn.disabled = false;
        }
    }

    if (createBtn && nameInput) {
        createBtn.addEventListener('click', handleCreateAccount);
        nameInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleCreateAccount();
        });
    }

    // Check Balance feature
    const checkBalanceBtn = document.getElementById('check-balance-btn');
    const checkBalanceIdInput = document.getElementById('check-balance-id');
    const checkBalanceResult = document.getElementById('check-balance-result');

    async function handleCheckBalance() {
        const idStr = checkBalanceIdInput.value.trim();
        if (!idStr) return alert('Please enter an Account ID.');

        const originalText = checkBalanceBtn.innerHTML;
        checkBalanceBtn.innerHTML = "<i class='bx bx-loader bx-spin'></i>";
        checkBalanceBtn.disabled = true;
        checkBalanceResult.style.display = 'none';

        try {
            const acc = await apiCall(`/api/accounts/${idStr}`);
            checkBalanceResult.innerHTML = `Balance for <strong>${acc.name}</strong> (ACC-${String(acc.id).padStart(4, '0')}): <br><strong style="color: var(--primary-color); font-size: 24px;">${formatter.format(acc.balance)}</strong>`;
            checkBalanceResult.style.display = 'block';
        } catch (error) {
            checkBalanceResult.innerHTML = `<span style="color: var(--danger-color);"><i class='bx bx-error-circle'></i> Account not found</span>`;
            checkBalanceResult.style.display = 'block';
        } finally {
            checkBalanceBtn.innerHTML = originalText;
            checkBalanceBtn.disabled = false;
        }
    }

    if (checkBalanceBtn && checkBalanceIdInput) {
        checkBalanceBtn.addEventListener('click', handleCheckBalance);
        checkBalanceIdInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleCheckBalance();
        });
    }

    // Generic Form Handler
    function setupForm(formId, messageId, apiEndpoint) {
        const form = document.getElementById(formId);
        const msgEl = document.getElementById(messageId);
        
        if (!form) return;

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const accountIdStr = form.querySelector('select').value;
            const amountStr = form.querySelector('input[type="number"]').value;
            
            if (!accountIdStr || !amountStr) return;

            const id = parseInt(accountIdStr);
            const amount = parseFloat(amountStr);

            const btn = form.querySelector('button');
            const originalText = btn.innerHTML;

            btn.innerHTML = "<i class='bx bx-loader bx-spin'></i> Processing...";
            btn.disabled = true;
            msgEl.className = 'form-message'; // reset

            try {
                await apiCall(apiEndpoint, 'POST', { id, amount });
                
                msgEl.textContent = `Transaction successful!`;
                msgEl.classList.add('success');
                form.reset();
                
                await loadData(); // refresh all data
            } catch (error) {
                msgEl.textContent = error.message || "Transaction failed";
                msgEl.classList.add('error');
            } finally {
                btn.innerHTML = originalText;
                btn.disabled = false;
                
                setTimeout(() => {
                    msgEl.className = 'form-message';
                }, 4000);
            }
        });
    }

    // Setup forms
    setupForm('deposit-form', 'deposit-message', '/api/accounts/deposit');
    setupForm('withdraw-form', 'withdraw-message', '/api/accounts/withdraw');

    // Header Refresh Button
    const refreshBtn = document.getElementById('refresh-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', async () => {
            const icon = refreshBtn.querySelector('i');
            icon.classList.add('bx-spin');
            await loadData();
            setTimeout(() => icon.classList.remove('bx-spin'), 500);
        });
    }

    // Initial Load
    loadData();
});
