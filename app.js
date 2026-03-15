document.addEventListener('DOMContentLoaded', () => {
    const $ = (id) => document.getElementById(id);

    // Set default dates
    const today = new Date();
    const dueDate = new Date(today);
    dueDate.setDate(dueDate.getDate() + 30);
    $('invoiceDate').value = formatDateInput(today);
    $('dueDate').value = formatDateInput(dueDate);

    function formatDateInput(date) {
        return date.toISOString().split('T')[0];
    }

    function formatDateDisplay(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr + 'T00:00:00');
        return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    }

    function formatCurrency(amount) {
        return '$' + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    // Line items
    let items = [];

    function addItem() {
        items.push({ description: '', qty: 1, rate: 0 });
        renderItems();
    }

    function removeItem(index) {
        items.splice(index, 1);
        renderItems();
        updatePreview();
    }

    function renderItems() {
        const container = $('lineItems');
        container.innerHTML = '';

        items.forEach((item, i) => {
            const row = document.createElement('div');
            row.className = 'line-item';

            const amount = item.qty * item.rate;

            row.innerHTML = `
                <input type="text" value="${escapeHtml(item.description)}" placeholder="Item description" data-index="${i}" data-field="description">
                <input type="number" value="${item.qty}" min="0" step="1" data-index="${i}" data-field="qty">
                <input type="number" value="${item.rate}" min="0" step="0.01" data-index="${i}" data-field="rate">
                <div class="amount-display">${formatCurrency(amount)}</div>
                <button class="btn-remove" data-index="${i}" title="Remove item">&times;</button>
            `;

            container.appendChild(row);
        });

        // Bind events
        container.querySelectorAll('input').forEach((input) => {
            input.addEventListener('input', (e) => {
                const idx = parseInt(e.target.dataset.index);
                const field = e.target.dataset.field;
                if (field === 'description') {
                    items[idx].description = e.target.value;
                } else if (field === 'qty') {
                    items[idx].qty = parseFloat(e.target.value) || 0;
                } else if (field === 'rate') {
                    items[idx].rate = parseFloat(e.target.value) || 0;
                }
                updateAmountDisplay(idx);
                updatePreview();
            });
        });

        container.querySelectorAll('.btn-remove').forEach((btn) => {
            btn.addEventListener('click', (e) => {
                removeItem(parseInt(e.target.dataset.index));
            });
        });
    }

    function updateAmountDisplay(index) {
        const container = $('lineItems');
        const rows = container.querySelectorAll('.line-item');
        if (rows[index]) {
            const amount = items[index].qty * items[index].rate;
            rows[index].querySelector('.amount-display').textContent = formatCurrency(amount);
        }
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    // Preview update
    function updatePreview() {
        $('prevBizName').textContent = $('bizName').value || 'Your Business Name';
        $('prevBizAddress').textContent = $('bizAddress').value || '123 Main St, City, State 12345';
        $('prevBizEmail').textContent = $('bizEmail').value || 'you@business.com';

        $('prevClientName').textContent = $('clientName').value || 'Client Name';
        $('prevClientAddress').textContent = $('clientAddress').value || '456 Oak Ave, City, State 67890';
        $('prevClientEmail').textContent = $('clientEmail').value || 'client@company.com';

        $('prevInvoiceNum').textContent = $('invoiceNum').value || 'INV-001';
        $('prevDate').textContent = formatDateDisplay($('invoiceDate').value);
        $('prevDueDate').textContent = formatDateDisplay($('dueDate').value);

        // Line items
        const tbody = $('prevItems');
        if (items.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="empty-row">No items added</td></tr>';
        } else {
            tbody.innerHTML = items.map((item) => {
                const amount = item.qty * item.rate;
                return `<tr>
                    <td>${escapeHtml(item.description) || '-'}</td>
                    <td>${item.qty}</td>
                    <td>${formatCurrency(item.rate)}</td>
                    <td>${formatCurrency(amount)}</td>
                </tr>`;
            }).join('');
        }

        // Totals
        const subtotal = items.reduce((sum, item) => sum + (item.qty * item.rate), 0);
        const taxRate = parseFloat($('taxRate').value) || 0;
        const tax = subtotal * (taxRate / 100);
        const total = subtotal + tax;

        $('prevSubtotal').textContent = formatCurrency(subtotal);
        $('prevTaxRate').textContent = taxRate;
        $('prevTax').textContent = formatCurrency(tax);
        $('prevTotal').textContent = formatCurrency(total);
    }

    // Bind editor inputs to preview
    const editorInputs = [
        'bizName', 'bizAddress', 'bizEmail',
        'clientName', 'clientAddress', 'clientEmail',
        'invoiceNum', 'invoiceDate', 'dueDate', 'taxRate'
    ];

    editorInputs.forEach((id) => {
        $(id).addEventListener('input', updatePreview);
    });

    // Add item button
    $('addItemBtn').addEventListener('click', addItem);

    // Download PDF
    $('downloadBtn').addEventListener('click', () => {
        const invoice = $('invoicePreview');
        const invoiceNum = $('invoiceNum').value || 'INV-001';

        const opt = {
            margin: 0,
            filename: `${invoiceNum}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        // Temporarily adjust for PDF
        const originalPadding = invoice.style.padding;
        invoice.style.padding = '40px';

        html2pdf().set(opt).from(invoice).save().then(() => {
            invoice.style.padding = originalPadding;
        });
    });

    // Initialize
    updatePreview();
});
