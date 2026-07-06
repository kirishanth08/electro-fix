/**
 * admin.js - Admin Dashboard Logic
 *
 * Handles: sidebar toggle, row highlighting, status-select demo,
 * search/filter on list pages, View/Edit/Delete/Download actions,
 * New Repair / Add User / New Invoice creation, and Settings save
 * feedback. Everything is wired generically (by reading table
 * headers) so the same script works across the Dashboard, Repairs,
 * Users, Invoices and Settings pages without page-specific IDs.
 */

(function () {
    'use strict';

    // ============================================
    // HTML ESCAPING
    // Table/modal content below is built with string concatenation
    // and innerHTML. Any value that originated from user input (row
    // data read from the table, or values typed into the Add/Edit
    // forms) must be escaped before being re-inserted as HTML, or a
    // customer/device/name containing "<" or "\"" could inject markup
    // or scripts into the admin page.
    // ============================================
    function escapeHtml(value) {
        return String(value == null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    document.addEventListener('DOMContentLoaded', function () {
        initSidebarToggle();
        initTableRowHighlight();
        initStatusUpdateDemo();
        initSearchAndFilters();
        initTableActions();
        initAddButtons();
        initSettingsForms();
        console.log('Admin dashboard initialized');
    });

    // ============================================
    // SIDEBAR TOGGLE (Mobile)
    // ============================================
    function initSidebarToggle() {
        const sidebarToggle = document.querySelector('.admin-sidebar-toggle');
        const adminSidebar = document.querySelector('.admin-sidebar');

        if (sidebarToggle && adminSidebar) {
            sidebarToggle.addEventListener('click', function () {
                adminSidebar.classList.toggle('active');
            });
        }
    }

    // ============================================
    // TABLE ROW CLICK (Highlight)
    // ============================================
    function initTableRowHighlight() {
        document.querySelectorAll('.admin-table tbody tr').forEach(function (row) {
            row.addEventListener('click', function (e) {
                if (e.target.closest('button') || e.target.closest('a')) return;
                document.querySelectorAll('.admin-table tbody tr').forEach(function (r) {
                    r.classList.remove('table-active');
                });
                this.classList.add('table-active');
            });
        });
    }

    // ============================================
    // STATUS UPDATE (Demo <select> in a row)
    // ============================================
    function initStatusUpdateDemo() {
        document.querySelectorAll('.status-update').forEach(function (select) {
            select.addEventListener('change', function () {
                const badge = this.closest('tr').querySelector('.status-badge');
                if (badge) {
                    const value = this.value;
                    const statusMap = {
                        'pending': 'Pending',
                        'in-progress': 'In Progress',
                        'completed': 'Completed',
                        'cancelled': 'Cancelled'
                    };
                    badge.className = 'status-badge ' + value;
                    badge.textContent = statusMap[value] || value;
                }
            });
        });
    }

    // ============================================
    // TOAST (Success Feedback)
    // ============================================
    let toastTimer = null;
    function ensureToast() {
        let toast = document.getElementById('adminToast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'adminToast';
            toast.className = 'admin-toast';
            toast.setAttribute('role', 'status');
            toast.setAttribute('aria-live', 'polite');
            toast.innerHTML = '<i class="fas fa-check-circle"></i><span id="adminToastMessage">Saved!</span>';
            document.body.appendChild(toast);
        }
        return toast;
    }

    function showAdminToast(message) {
        const toast = ensureToast();
        toast.querySelector('#adminToastMessage').textContent = message;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            toast.classList.remove('show');
        }, 3000);
    }

    // ============================================
    // TABLE / ROW HELPERS
    // ============================================
    function getHeaders(table) {
        return Array.from(table.querySelectorAll('thead th')).map(function (th) {
            return th.textContent.trim();
        });
    }

    function getRowData(row) {
        const table = row.closest('table');
        if (!table) return {};
        const headers = getHeaders(table);
        const cells = row.querySelectorAll('td');
        const data = {};
        headers.forEach(function (h, i) {
            if (h !== 'Action' && cells[i]) data[h] = cells[i].textContent.trim();
        });
        return data;
    }

    function getTableType(table) {
        const headers = getHeaders(table);
        if (headers.indexOf('Role') > -1) return 'users';
        if (headers.indexOf('Invoice #') > -1) return 'invoices';
        if (headers.indexOf('Job #') > -1 || headers.indexOf('Device') > -1) return 'repairs';
        return 'generic';
    }

    function todayStr() {
        return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }

    function findStatH3(label) {
        let found = null;
        document.querySelectorAll('.stat-card').forEach(function (card) {
            const p = card.querySelector('.stat-info p');
            if (p && p.textContent.trim() === label) found = card.querySelector('.stat-info h3');
        });
        return found;
    }

    function sidebarBadge(href) {
        const link = document.querySelector('.admin-link[href="' + href + '"]');
        return link ? link.querySelector('.badge') : null;
    }

    function bumpCount(elements, delta) {
        elements.forEach(function (el) {
            if (!el) return;
            const isMoney = el.textContent.indexOf('$') > -1;
            const raw = el.textContent.replace(/[^0-9.]/g, '');
            const n = parseFloat(raw);
            if (isNaN(n)) return;
            const next = Math.max(0, n + delta);
            el.textContent = isMoney ? ('$' + next.toLocaleString()) : String(Math.round(next));
        });
    }

    // ============================================
    // SEARCH + FILTER (Repairs / Users / Invoices)
    // ============================================
    function initSearchAndFilters() {
        document.querySelectorAll('.admin-filters').forEach(function (filterBar) {
            const container = filterBar.parentElement;
            const table = container ? container.querySelector('.admin-table') : null;
            if (!table) return;

            const searchInput = filterBar.querySelector('input[type="text"]');
            const searchBtn = filterBar.querySelector('.input-group button');
            const selects = Array.from(filterBar.querySelectorAll('select.form-select'));

            function applyFilters() {
                const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
                const rows = table.querySelectorAll('tbody tr');

                rows.forEach(function (row) {
                    let visible = true;

                    if (query && !row.textContent.toLowerCase().includes(query)) {
                        visible = false;
                    }

                    if (visible) {
                        const data = getRowData(row);
                        selects.forEach(function (select) {
                            if (!visible) return;
                            const value = select.value;
                            const firstOptionText = select.options[0].textContent.trim();
                            if (value === firstOptionText) return; // "All ..." = no filter

                            let headerName = firstOptionText.replace(/^All\s+/i, '');
                            const lower = headerName.toLowerCase();
                            if (lower === 'devices') headerName = 'Device';
                            else if (lower === 'roles') headerName = 'Role';
                            else if (lower === 'time') return; // date-range filter not applicable to static demo data

                            const cellVal = (data[headerName] || '').toLowerCase();
                            if (!cellVal.includes(value.toLowerCase())) visible = false;
                        });
                    }

                    row.style.display = visible ? '' : 'none';
                });

                updateFooterCount(table);
            }

            if (searchInput) searchInput.addEventListener('input', applyFilters);
            if (searchBtn) {
                searchBtn.addEventListener('click', function (e) {
                    e.preventDefault();
                    applyFilters();
                });
            }
            selects.forEach(function (select) {
                select.addEventListener('change', applyFilters);
            });
        });
    }

    function updateFooterCount(table) {
        const card = table.closest('.admin-card');
        if (!card) return;
        const footer = card.querySelector('.admin-table-footer span');
        if (!footer) return;
        const rows = Array.from(table.querySelectorAll('tbody tr'));
        const total = rows.length;
        const visible = rows.filter(function (r) { return r.style.display !== 'none'; }).length;
        footer.textContent = visible === total
            ? ('Showing all ' + total + ' results')
            : ('Showing ' + visible + ' of ' + total + ' results');
    }

    // ============================================
    // GENERIC MODAL (View / Edit / Add)
    // ============================================
    function ensureModal() {
        let modalEl = document.getElementById('adminGenericModal');
        if (!modalEl) {
            modalEl = document.createElement('div');
            modalEl.className = 'modal fade admin-modal';
            modalEl.id = 'adminGenericModal';
            modalEl.setAttribute('tabindex', '-1');
            modalEl.innerHTML =
                '<div class="modal-dialog modal-dialog-centered">' +
                '  <div class="modal-content">' +
                '    <div class="modal-header">' +
                '      <h5 class="modal-title" id="adminModalTitle">Details</h5>' +
                '      <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>' +
                '    </div>' +
                '    <div class="modal-body" id="adminModalBody"></div>' +
                '    <div class="modal-footer" id="adminModalFooter"></div>' +
                '  </div>' +
                '</div>';
            document.body.appendChild(modalEl);
        }
        return modalEl;
    }

    function openModal(modalEl) {
        const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
        modal.show();
        return modal;
    }

    // ---- View ----
    function openViewModal(row) {
        const data = getRowData(row);
        const modalEl = ensureModal();
        modalEl.querySelector('#adminModalTitle').innerHTML = '<i class="fas fa-eye me-2 text-clay"></i>Details';

        let bodyHtml = '<div class="detail-card">';
        Object.keys(data).forEach(function (key) {
            bodyHtml += '<div class="detail-row"><span class="detail-label">' + escapeHtml(key) + '</span>' +
                '<span class="detail-value">' + escapeHtml(data[key]) + '</span></div>';
        });
        bodyHtml += '</div>';

        modalEl.querySelector('#adminModalBody').innerHTML = bodyHtml;
        modalEl.querySelector('#adminModalFooter').innerHTML =
            '<button type="button" class="btn btn-outline-custom" data-bs-dismiss="modal">Close</button>';

        openModal(modalEl);
    }

    // ---- Form field builders ----
    function textField(id, label, value, type) {
        return '<div class="mb-3"><label class="form-label fw-semibold" for="' + id + '">' + escapeHtml(label) + '</label>' +
            '<input type="' + (type || 'text') + '" class="form-control form-control-custom" id="' + id + '" value="' + escapeHtml(value || '') + '"></div>';
    }

    function selectField(id, label, options, current) {
        let html = '<div class="mb-3"><label class="form-label fw-semibold" for="' + id + '">' + escapeHtml(label) + '</label>' +
            '<select class="form-select form-control-custom" id="' + id + '">';
        options.forEach(function (o) {
            const selected = (o.v === current || o.l === current) ? ' selected' : '';
            html += '<option value="' + escapeHtml(o.v) + '"' + selected + '>' + escapeHtml(o.l) + '</option>';
        });
        html += '</select></div>';
        return html;
    }

    const STATUS_OPTIONS = [
        { v: 'pending', l: 'Pending' },
        { v: 'in-progress', l: 'In Progress' },
        { v: 'completed', l: 'Completed' },
        { v: 'cancelled', l: 'Cancelled' }
    ];
    const ROLE_OPTIONS = [
        { v: 'Admin', l: 'Admin' },
        { v: 'Customer', l: 'Customer' },
        { v: 'Technician', l: 'Technician' }
    ];
    const USER_STATUS_OPTIONS = [
        { v: 'Active', l: 'Active' },
        { v: 'Inactive', l: 'Inactive' }
    ];
    const INVOICE_STATUS_OPTIONS = [
        { v: 'Paid', l: 'Paid' },
        { v: 'Pending', l: 'Pending' },
        { v: 'Overdue', l: 'Overdue' }
    ];

    // ---- Edit ----
    function openEditModal(row) {
        const table = row.closest('table');
        const type = getTableType(table);
        const data = getRowData(row);
        const modalEl = ensureModal();

        modalEl.querySelector('#adminModalTitle').innerHTML =
            '<i class="fas fa-edit me-2 text-clay"></i>Edit ' + (type === 'users' ? 'User' : 'Repair');

        let formHtml = '<form id="adminEditForm">';
        if (type === 'repairs') {
            const currentStatus = (data['Status'] || '').toLowerCase().replace(/\s+/g, '-');
            formHtml += selectField('editStatus', 'Status', STATUS_OPTIONS, currentStatus);
            if (typeof data['Amount'] !== 'undefined') {
                formHtml += textField('editAmount', 'Amount', data['Amount']);
            }
        } else if (type === 'users') {
            formHtml += textField('editName', 'Name', data['User']);
            formHtml += textField('editEmail', 'Email', data['Email'], 'email');
            formHtml += textField('editPhone', 'Phone', data['Phone']);
            formHtml += selectField('editRole', 'Role', ROLE_OPTIONS, data['Role']);
            formHtml += selectField('editUserStatus', 'Status', USER_STATUS_OPTIONS, data['Status']);
        } else {
            formHtml += '<p class="text-slate">Nothing to edit for this item.</p>';
        }
        formHtml += '</form>';

        modalEl.querySelector('#adminModalBody').innerHTML = formHtml;
        modalEl.querySelector('#adminModalFooter').innerHTML =
            '<button type="button" class="btn btn-outline-custom" data-bs-dismiss="modal">Cancel</button>' +
            '<button type="button" class="btn btn-primary-custom" id="adminSaveEditBtn"><i class="fas fa-save me-2"></i>Save Changes</button>';

        const modal = openModal(modalEl);

        modalEl.querySelector('#adminSaveEditBtn').onclick = function () {
            applyEdit(row, type);
            modal.hide();
            showAdminToast((type === 'users' ? 'User' : 'Repair') + ' updated successfully!');
        };
    }

    function applyEdit(row, type) {
        const table = row.closest('table');
        const headers = getHeaders(table);
        const cells = row.querySelectorAll('td');

        function setCell(headerName, html) {
            const idx = headers.indexOf(headerName);
            if (idx > -1 && cells[idx]) cells[idx].innerHTML = html;
        }

        if (type === 'repairs') {
            const statusMap = { pending: 'Pending', 'in-progress': 'In Progress', completed: 'Completed', cancelled: 'Cancelled' };
            const statusVal = document.getElementById('editStatus').value;
            setCell('Status', '<span class="status-badge ' + statusVal + '">' + statusMap[statusVal] + '</span>');
            const amountInput = document.getElementById('editAmount');
            if (amountInput) setCell('Amount', '<span class="fw-bold">' + escapeHtml(amountInput.value) + '</span>');
        } else if (type === 'users') {
            const name = document.getElementById('editName').value;
            const email = document.getElementById('editEmail').value;
            const phone = document.getElementById('editPhone').value;
            const role = document.getElementById('editRole').value;
            const status = document.getElementById('editUserStatus').value;

            const nameSpan = row.querySelector('td:first-child span.fw-bold');
            if (nameSpan) nameSpan.textContent = name;
            setCell('Email', escapeHtml(email));
            setCell('Phone', escapeHtml(phone));

            const roleClasses = { Admin: 'bg-clay text-white', Customer: 'bg-lavender text-dark', Technician: 'bg-mint text-dark' };
            setCell('Role', '<span class="badge ' + (roleClasses[role] || 'bg-lavender text-dark') + '">' + role + '</span>');
            setCell('Status', '<span class="status-badge ' + (status === 'Active' ? 'completed' : 'pending') + '">' + status + '</span>');
        }
    }

    // ---- Delete ----
    function handleDelete(row) {
        const type = getTableType(row.closest('table'));
        const data = getRowData(row);
        const label = data['User'] || data['Customer'] || 'this item';

        if (window.confirm('Are you sure you want to delete ' + label + '? This action cannot be undone.')) {
            row.remove();
            showAdminToast('Deleted successfully!');
            if (type === 'users') {
                bumpCount([findStatH3('Total Users'), sidebarBadge('admin-users.html')], -1);
            }
        }
    }

    // ---- Download ----
    function handleDownload(row) {
        const data = getRowData(row);
        const invId = data['Invoice #'] || data['Job #'] || '';
        showAdminToast('Invoice ' + invId + ' downloaded.');
    }

    // ---- Delegated click handling for row actions ----
    function initTableActions() {
        document.addEventListener('click', function (e) {
            const btn = e.target.closest('.admin-table button');
            if (!btn) return;
            const row = btn.closest('tr');
            if (!row) return;

            const label = btn.textContent.trim();
            if (label === 'View') {
                e.preventDefault();
                openViewModal(row);
            } else if (label === 'Edit') {
                e.preventDefault();
                openEditModal(row);
            } else if (label === 'Delete') {
                e.preventDefault();
                handleDelete(row);
            } else if (label === 'Download') {
                e.preventDefault();
                handleDownload(row);
            }
        });
    }

    // ============================================
    // ADD NEW (New Repair / Add User / New Invoice)
    // ============================================
    function nextNumber(table, columnHeader, prefix, base) {
        const headers = getHeaders(table);
        const idx = headers.indexOf(columnHeader);
        let max = base || 2040;
        table.querySelectorAll('tbody tr').forEach(function (row) {
            const cell = row.querySelectorAll('td')[idx];
            if (!cell) return;
            const n = parseInt(cell.textContent.replace(/[^0-9]/g, ''), 10);
            if (!isNaN(n) && n > max) max = n;
        });
        return prefix + (max + 1);
    }

    function openAddModal(type, table) {
        const modalEl = ensureModal();
        const titleMap = { repairs: 'New Repair Request', users: 'Add New User', invoices: 'Create New Invoice' };
        modalEl.querySelector('#adminModalTitle').innerHTML = '<i class="fas fa-plus me-2 text-clay"></i>' + (titleMap[type] || 'Add New');

        let formHtml = '<form id="adminAddForm">';
        if (type === 'repairs') {
            formHtml += textField('addCustomer', 'Customer Name', '');
            formHtml += textField('addDevice', 'Device', '');
            formHtml += textField('addIssue', 'Issue', '');
            formHtml += selectField('addStatus', 'Status', STATUS_OPTIONS, 'pending');
            formHtml += textField('addAmount', 'Amount', '$0.00');
        } else if (type === 'users') {
            formHtml += textField('addName', 'Full Name', '');
            formHtml += textField('addEmail', 'Email', '', 'email');
            formHtml += textField('addPhone', 'Phone', '');
            formHtml += selectField('addRole', 'Role', ROLE_OPTIONS, 'Customer');
        } else if (type === 'invoices') {
            formHtml += textField('addCustomer', 'Customer Name', '');
            formHtml += textField('addJob', 'Job #', '');
            formHtml += textField('addAmount', 'Amount', '$0.00');
            formHtml += selectField('addInvStatus', 'Status', INVOICE_STATUS_OPTIONS, 'Pending');
        }
        formHtml += '</form>';

        modalEl.querySelector('#adminModalBody').innerHTML = formHtml;
        const saveLabelMap = { repairs: 'Create Repair', users: 'Add User', invoices: 'Create Invoice' };
        modalEl.querySelector('#adminModalFooter').innerHTML =
            '<button type="button" class="btn btn-outline-custom" data-bs-dismiss="modal">Cancel</button>' +
            '<button type="button" class="btn btn-primary-custom" id="adminSaveAddBtn"><i class="fas fa-plus me-2"></i>' + (saveLabelMap[type] || 'Add') + '</button>';

        const modal = openModal(modalEl);

        modalEl.querySelector('#adminSaveAddBtn').onclick = function () {
            const ok = addRow(type, table);
            if (ok) modal.hide();
        };
    }

    function addRow(type, table) {
        const tbody = table.querySelector('tbody');
        const headers = getHeaders(table);
        const tr = document.createElement('tr');
        let rowHtml = '';

        if (type === 'repairs') {
            const customer = document.getElementById('addCustomer').value.trim();
            const device = document.getElementById('addDevice').value.trim();
            const issue = document.getElementById('addIssue').value.trim();
            const status = document.getElementById('addStatus').value;
            const amount = document.getElementById('addAmount').value.trim() || '$0.00';

            if (!customer || !device) {
                showAdminToast('Please fill in customer and device.');
                return false;
            }

            const statusMap = { pending: 'Pending', 'in-progress': 'In Progress', completed: 'Completed', cancelled: 'Cancelled' };
            const jobNum = nextNumber(table, 'Job #', '#');

            headers.forEach(function (h) {
                if (h === 'Job #') rowHtml += '<td><span class="fw-bold">' + escapeHtml(jobNum) + '</span></td>';
                else if (h === 'Customer') rowHtml += '<td>' + escapeHtml(customer) + '</td>';
                else if (h === 'Device') rowHtml += '<td>' + escapeHtml(device) + '</td>';
                else if (h === 'Issue') rowHtml += '<td>' + (issue ? escapeHtml(issue) : '—') + '</td>';
                else if (h === 'Status') rowHtml += '<td><span class="status-badge ' + status + '">' + statusMap[status] + '</span></td>';
                else if (h === 'Date') rowHtml += '<td>' + todayStr() + '</td>';
                else if (h === 'Amount') rowHtml += '<td>' + escapeHtml(amount) + '</td>';
                else if (h === 'Action') rowHtml += '<td><button class="btn btn-sm btn-outline-custom">View</button> <button class="btn btn-sm btn-outline-custom">Edit</button></td>';
                else rowHtml += '<td></td>';
            });

            tr.innerHTML = rowHtml;
            tbody.insertBefore(tr, tbody.firstChild);
            showAdminToast('New repair request created successfully!');
            bumpCount([findStatH3('Total Repairs'), sidebarBadge('admin-repairs.html')], 1);
            return true;

        } else if (type === 'users') {
            const name = document.getElementById('addName').value.trim();
            const email = document.getElementById('addEmail').value.trim();
            const phone = document.getElementById('addPhone').value.trim();
            const role = document.getElementById('addRole').value;

            if (!name || !email) {
                showAdminToast('Please fill in name and email.');
                return false;
            }

            const roleClasses = { Admin: 'bg-clay text-white', Customer: 'bg-lavender text-dark', Technician: 'bg-mint text-dark' };

            headers.forEach(function (h) {
                if (h === 'User') {
                    rowHtml += '<td><div class="d-flex align-items-center gap-2">' +
                        '<img src="https://i.pravatar.cc/32?u=' + encodeURIComponent(email) + '" class="rounded-circle" width="32" height="32" alt="User">' +
                        '<span class="fw-bold">' + escapeHtml(name) + '</span></div></td>';
                } else if (h === 'Email') rowHtml += '<td>' + escapeHtml(email) + '</td>';
                else if (h === 'Phone') rowHtml += '<td>' + (phone ? escapeHtml(phone) : '—') + '</td>';
                else if (h === 'Role') rowHtml += '<td><span class="badge ' + (roleClasses[role] || 'bg-lavender text-dark') + '">' + role + '</span></td>';
                else if (h === 'Status') rowHtml += '<td><span class="status-badge completed">Active</span></td>';
                else if (h === 'Joined') rowHtml += '<td>' + todayStr() + '</td>';
                else if (h === 'Action') rowHtml += '<td><button class="btn btn-sm btn-outline-custom">Edit</button> <button class="btn btn-sm btn-outline-custom text-danger">Delete</button></td>';
                else rowHtml += '<td></td>';
            });

            tr.innerHTML = rowHtml;
            tbody.insertBefore(tr, tbody.firstChild);
            showAdminToast('User added successfully!');
            bumpCount([findStatH3('Total Users'), sidebarBadge('admin-users.html')], 1);
            return true;

        } else if (type === 'invoices') {
            const customer = document.getElementById('addCustomer').value.trim();
            const job = document.getElementById('addJob').value.trim();
            const amount = document.getElementById('addAmount').value.trim() || '$0.00';
            const status = document.getElementById('addInvStatus').value;

            if (!customer) {
                showAdminToast('Please fill in customer name.');
                return false;
            }

            const invNum = nextNumber(table, 'Invoice #', '#INV-');
            const statusClassMap = { Paid: 'completed', Pending: 'pending', Overdue: 'in-progress' };

            headers.forEach(function (h) {
                if (h === 'Invoice #') rowHtml += '<td><span class="fw-bold text-clay">' + escapeHtml(invNum) + '</span></td>';
                else if (h === 'Customer') rowHtml += '<td>' + escapeHtml(customer) + '</td>';
                else if (h === 'Job #') rowHtml += '<td>' + (job ? escapeHtml(job) : '—') + '</td>';
                else if (h === 'Amount') rowHtml += '<td><span class="fw-bold">' + escapeHtml(amount) + '</span></td>';
                else if (h === 'Status') rowHtml += '<td><span class="status-badge ' + (statusClassMap[status] || 'pending') + '">' + status + '</span></td>';
                else if (h === 'Date') rowHtml += '<td>' + todayStr() + '</td>';
                else if (h === 'Action') rowHtml += '<td><button class="btn btn-sm btn-outline-custom">View</button> <button class="btn btn-sm btn-outline-custom">Download</button></td>';
                else rowHtml += '<td></td>';
            });

            tr.innerHTML = rowHtml;
            tbody.insertBefore(tr, tbody.firstChild);
            showAdminToast('Invoice created successfully!');
            bumpCount([findStatH3('Total Invoices'), sidebarBadge('admin-invoices.html')], 1);
            return true;
        }

        return false;
    }

    function initAddButtons() {
        document.addEventListener('click', function (e) {
            const btn = e.target.closest('.admin-filters a.btn-primary-custom, .admin-filters button.btn-primary-custom');
            if (!btn) return;
            const href = btn.getAttribute('href');
            if (href && href !== '#') return;

            e.preventDefault();
            const main = btn.closest('main') || document;
            const table = main.querySelector('.admin-table');
            const type = table ? getTableType(table) : 'generic';
            if (type === 'generic' || !table) return;

            openAddModal(type, table);
        });
    }

    // ============================================
    // SETTINGS FORMS (Save Changes)
    // ============================================
    function initSettingsForms() {
        document.querySelectorAll('.tab-content form').forEach(function (form) {
            form.addEventListener('submit', function (e) {
                e.preventDefault();
                showAdminToast('Settings saved successfully!');
            });
        });
    }

})();
