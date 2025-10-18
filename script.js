document.addEventListener('DOMContentLoaded', () => {
    // Note: Firebase is included in HTML but not initialized here. For full production, add firebase.initializeApp(yourConfig) and replace localStorage with Firestore operations.
    // For now, using localStorage to make it functional without config.

    let logs = localStorage.getItem('logs') ? JSON.parse(localStorage.getItem('logs')) : [];
    let truckerData = localStorage.getItem('truckerData') ? JSON.parse(localStorage.getItem('truckerData')) : [];
    let storesData = localStorage.getItem('storesData') ? JSON.parse(localStorage.getItem('storesData')) : [];
    let isEditMode = false;
    let isTruckerEdit = false;
    let isStoresEdit = false;

    // Set current date in PH time for add entry
    const setCurrentDate = () => {
        const now = new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' });
        const date = new Date(now);
        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const dd = String(date.getDate()).padStart(2, '0');
        document.getElementById('dateReceived').value = `${yyyy}-${mm}-${dd}`;
    };
    setCurrentDate();

    // Tab switching
    const addTab = document.getElementById('addTab');
    const viewTab = document.getElementById('viewTab');
    const truckerTab = document.getElementById('truckerTab');
    const storesTab = document.getElementById('storesTab');
    const addModal = document.getElementById('addModal');
    const viewModal = document.getElementById('viewModal');
    const truckerSection = document.getElementById('truckerSection');
    const storesSection = document.getElementById('storesSection');

    function switchTab(tab) {
        if (isEditMode) {
            saveLogsFromTable();
            toggleEditLogs.textContent = 'Edit';
            document.getElementById('logTable').classList.remove('edit-mode');
            isEditMode = false;
            renderLogs();
        }
        if (isTruckerEdit) {
            saveTruckersFromTable();
            toggleEditTruckers.textContent = 'Edit';
            document.getElementById('truckerTable').classList.remove('edit-mode');
            isTruckerEdit = false;
            renderTruckerData();
        }
        if (isStoresEdit) {
            saveStoresFromTable();
            toggleEditStores.textContent = 'Edit';
            document.getElementById('storesTable').classList.remove('edit-mode');
            isStoresEdit = false;
            renderStoresData();
        }
        addTab.classList.remove('active');
        viewTab.classList.remove('active');
        truckerTab.classList.remove('active');
        storesTab.classList.remove('active');
        addModal.style.display = 'none';
        viewModal.style.display = 'none';
        truckerSection.style.display = 'none';
        storesSection.style.display = 'none';
        if (tab === 'add') {
            addTab.classList.add('active');
            addModal.style.display = 'block';
        } else if (tab === 'view') {
            viewTab.classList.add('active');
            viewModal.style.display = 'block';
            renderLogs();
        } else if (tab === 'trucker') {
            truckerTab.classList.add('active');
            truckerSection.style.display = 'block';
            renderTruckerData();
        } else if (tab === 'stores') {
            storesTab.classList.add('active');
            storesSection.style.display = 'block';
            renderStoresData();
        }
    }

    addTab.addEventListener('click', () => switchTab('add'));
    viewTab.addEventListener('click', () => switchTab('view'));
    truckerTab.addEventListener('click', () => switchTab('trucker'));
    storesTab.addEventListener('click', () => switchTab('stores'));
    switchTab('add'); // Default tab

    // Trucker select other
    const truckerSelect = document.getElementById('truckerSelect');
    const truckerOther = document.getElementById('truckerOther');
    truckerSelect.addEventListener('change', () => {
        truckerOther.style.display = truckerSelect.value === 'Others' ? 'block' : 'none';
    });

    // BO select other
    const boCheckBySelect = document.getElementById('boCheckBySelect');
    const boOther = document.getElementById('boOther');
    boCheckBySelect.addEventListener('change', () => {
        boOther.style.display = boCheckBySelect.value === 'Others' ? 'block' : 'none';
    });

    // Edit log trucker other
    const editTruckerSelect = document.getElementById('editTruckerSelect');
    const editTruckerOther = document.getElementById('editTruckerOther');
    editTruckerSelect.addEventListener('change', () => {
        editTruckerOther.style.display = editTruckerSelect.value === 'Others' ? 'block' : 'none';
    });

    // Edit log BO other
    const editBoCheckBySelect = document.getElementById('editBoCheckBySelect');
    const editBoOther = document.getElementById('editBoOther');
    editBoCheckBySelect.addEventListener('change', () => {
        editBoOther.style.display = editBoCheckBySelect.value === 'Others' ? 'block' : 'none';
    });

    // Add trucker select other
    const addTruckerTruckerSelect = document.getElementById('addTruckerTruckerSelect');
    const addTruckerTruckerOther = document.getElementById('addTruckerTruckerOther');
    addTruckerTruckerSelect.addEventListener('change', () => {
        addTruckerTruckerOther.style.display = addTruckerTruckerSelect.value === 'Others' ? 'block' : 'none';
    });

    // Edit trucker other
    const editTruckerTruckerSelect = document.getElementById('editTruckerTruckerSelect');
    const editTruckerTruckerOther = document.getElementById('editTruckerTruckerOther');
    editTruckerTruckerSelect.addEventListener('change', () => {
        editTruckerTruckerOther.style.display = editTruckerTruckerSelect.value === 'Others' ? 'block' : 'none';
    });

    // Auto capitalization
    const plateNo = document.getElementById('plateNo');
    const invoice = document.getElementById('invoice');
    const storeCode = document.getElementById('storeCode');
    const editPlateNo = document.getElementById('editPlateNo');
    const editInvoice = document.getElementById('editInvoice');
    const editStoreCode = document.getElementById('editStoreCode');
    const editSku = document.getElementById('editSku');
    const addTruckerPlate = document.getElementById('addTruckerPlate');
    const editTruckerPlate = document.getElementById('editTruckerPlate');
    [plateNo, editPlateNo, editSku, addTruckerPlate, editTruckerPlate].forEach(input => {
        input.addEventListener('input', () => {
            input.value = input.value.toUpperCase();
        });
    });

    // Plate no lookup for trucker - real-time on input
    plateNo.addEventListener('input', () => lookupTrucker(plateNo.value, truckerSelect, truckerOther, document.getElementById('truckerInput')));
    editPlateNo.addEventListener('input', () => lookupTrucker(editPlateNo.value, editTruckerSelect, editTruckerOther, document.getElementById('editTruckerInput')));

    function lookupTrucker(plate, select, otherDiv, otherInput) {
        const found = truckerData.find(d => d.plateNo === plate);
        if (found && plate) {
            if (['DREAM', 'LLEYTON', 'PCL', 'FAST'].includes(found.trucker)) {
                select.value = found.trucker;
                otherDiv.style.display = 'none';
            } else {
                select.value = 'Others';
                otherDiv.style.display = 'block';
                otherInput.value = found.trucker;
            }
        } else {
            select.value = '';
            otherDiv.style.display = 'none';
            otherInput.value = '';
        }
    }

    // Items management for multiple SKUs
    let itemCount = 0;
    const itemsContainer = document.getElementById('itemsContainer');
    const addItemButton = document.getElementById('addItem');

    function addItem() {
        itemCount++;
        const itemRow = document.createElement('div');
        itemRow.classList.add('item-row');
        itemRow.innerHTML = `
            <div class="form-group">
                <label for="sku${itemCount}">SKU:</label>
                <input type="text" id="sku${itemCount}" list="skuList" required autocomplete="off">
            </div>
            <div class="form-group">
                <label for="qty${itemCount}">Qty:</label>
                <input type="number" id="qty${itemCount}" required min="0" title="Quantity (non-negative integer)">
            </div>
            <button type="button" class="remove-item">Remove</button>
        `;
        itemsContainer.appendChild(itemRow);

        const skuInput = itemRow.querySelector(`#sku${itemCount}`);
        skuInput.addEventListener('input', () => {
            skuInput.value = skuInput.value.toUpperCase();
        });

        const removeBtn = itemRow.querySelector('.remove-item');
        removeBtn.addEventListener('click', () => {
            if (itemsContainer.querySelectorAll('.item-row').length > 1) {
                itemRow.remove();
            }
        });
    }

    addItemButton.addEventListener('click', addItem);
    addItem(); // Add initial item row

    // Add entry with multiple SKUs
    const logForm = document.getElementById('logForm');
    logForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const dateReceived = document.getElementById('dateReceived').value;
        const truckerSel = truckerSelect.value;
        const truckerInput = document.getElementById('truckerInput');
        const trucker = truckerSel === 'Others' ? (truckerInput ? truckerInput.value : '') : truckerSel;
        const plateNo = document.getElementById('plateNo').value;
        const invoice = document.getElementById('invoice').value;
        const storeCode = document.getElementById('storeCode').value;
        const storeName = document.getElementById('storeName').value;
        const boSel = boCheckBySelect.value;
        const boInput = document.getElementById('boInput');
        const boCheckBy = boSel === 'Others' ? (boInput ? boInput.value : '') : boSel;
        const remarks = document.getElementById('remarks').value;

        if (!dateReceived || !trucker || !plateNo || !invoice || !storeCode || !storeName) {
            return;
        }

        const common = {dateReceived, trucker, plateNo, invoice, storeCode, storeName, boCheckBy: boCheckBy || '', remarks};

        let valid = true;
        const items = [];
        const itemRows = itemsContainer.querySelectorAll('.item-row');
        if (itemRows.length === 0) {
            return;
        }
        itemRows.forEach(row => {
            const skuInput = row.querySelector('input[type="text"]');
            const qtyInput = row.querySelector('input[type="number"]');
            const sku = skuInput.value;
            const qty = qtyInput.value;
            if (!sku || !qty) {
                valid = false;
            }
            items.push({sku, qty});
        });

        if (!valid) {
            return;
        }

        const baseId = Date.now();
        const newEntries = items.map((item, i) => ({
            id: baseId + i,
            ...common,
            ...item
        }));
        logs = [...logs, ...newEntries];
        localStorage.setItem('logs', JSON.stringify(logs));
        updateTruckerData(plateNo, trucker);
        updateStoresData(storeCode, storeName);
        logForm.reset();
        itemsContainer.innerHTML = '';
        addItem();
        truckerOther.style.display = 'none';
        boOther.style.display = 'none';
        setCurrentDate(); // Reset date after submit
        switchTab('view');
    });

    // Update trucker data
    function updateTruckerData(plate, trucker) {
        if (!plate || !trucker) return;
        const foundIndex = truckerData.findIndex(d => d.plateNo === plate);
        if (foundIndex === -1) {
            truckerData.push({plateNo: plate, trucker});
        } else {
            truckerData[foundIndex].trucker = trucker;
        }
        localStorage.setItem('truckerData', JSON.stringify(truckerData));
    }

    // Compare common fields for grouping
    function compareCommon(a, b) {
        return a.dateReceived === b.dateReceived &&
               a.trucker === b.trucker &&
               a.plateNo === b.plateNo &&
               a.invoice === b.invoice &&
               a.storeCode === b.storeCode &&
               a.storeName === b.storeName &&
               a.boCheckBy === b.boCheckBy &&
               a.remarks === b.remarks;
    }

    // Render logs with rowspan for common fields
    function renderLogs() {
        // Reload from localStorage to prevent loss
        logs = localStorage.getItem('logs') ? JSON.parse(localStorage.getItem('logs')) : [];
        // Default sort: date asc, then by common fields to group
        logs.sort((a, b) => {
            let cmp = new Date(a.dateReceived) - new Date(b.dateReceived);
            if (cmp !== 0) return cmp;
            cmp = a.trucker.localeCompare(b.trucker);
            if (cmp !== 0) return cmp;
            cmp = a.plateNo.localeCompare(b.plateNo);
            if (cmp !== 0) return cmp;
            cmp = a.invoice.localeCompare(b.invoice);
            if (cmp !== 0) return cmp;
            cmp = a.storeCode.localeCompare(b.storeCode);
            if (cmp !== 0) return cmp;
            cmp = a.storeName.localeCompare(b.storeName);
            if (cmp !== 0) return cmp;
            cmp = a.boCheckBy.localeCompare(b.boCheckBy);
            if (cmp !== 0) return cmp;
            cmp = a.remarks.localeCompare(b.remarks);
            if (cmp !== 0) return cmp;
            return 0;
        });

        // Group by common fields
        const groups = [];
        let currentGroup = [];
        logs.forEach(log => {
            if (currentGroup.length === 0 || compareCommon(currentGroup[0], log)) {
                currentGroup.push(log);
            } else {
                groups.push(currentGroup);
                currentGroup = [log];
            }
        });
        if (currentGroup.length > 0) groups.push(currentGroup);

        const tbody = document.querySelector('#logTable tbody');
        tbody.innerHTML = '';
        groups.forEach(group => {
            const len = group.length;
            if (len === 0) return;
            const first = group[0];
            const [yyyy, mm, dd] = first.dateReceived.split('-');
            const formattedDate = `${mm}/${dd}/${yyyy}`;

            const tr = document.createElement('tr');
            tr.appendChild(createTd(formattedDate, len));
            tr.appendChild(createTd(first.trucker, len));
            tr.appendChild(createTd(first.plateNo, len));
            tr.appendChild(createTd(first.invoice, len));
            tr.appendChild(createTd(first.storeCode, len));
            tr.appendChild(createTd(first.storeName, len));
            tr.appendChild(createTd(group[0].sku));
            tr.appendChild(createTd(group[0].qty));
            tr.appendChild(createTd(first.boCheckBy, len));
            tr.appendChild(createTd(first.remarks, len));
            tbody.appendChild(tr);

            for (let i = 1; i < len; i++) {
                const subTr = document.createElement('tr');
                subTr.appendChild(createTd(group[i].sku));
                subTr.appendChild(createTd(group[i].qty));
                tbody.appendChild(subTr);
            }
        });
    }

    function createTd(content, rowspan = 1) {
        const td = document.createElement('td');
        td.textContent = content;
        if (rowspan > 1) td.setAttribute('rowspan', rowspan);
        return td;
    }

    // Modals close
    const editModal = document.getElementById('editModal');
    const removeModal = document.getElementById('removeModal');
    const clearAllModal = document.getElementById('clearAllModal');
    const addTruckerModal = document.getElementById('addTruckerModal');
    const editTruckerModal = document.getElementById('editTruckerModal');
    const removeTruckerModal = document.getElementById('removeTruckerModal');
    const clearTruckerModal = document.getElementById('clearTruckerModal');
    const addMultipleTruckerModal = document.getElementById('addMultipleTruckerModal');
    const addStoreModal = document.getElementById('addStoreModal');
    const editStoreModal = document.getElementById('editStoreModal');
    const removeStoreModal = document.getElementById('removeStoreModal');
    const clearStoreModal = document.getElementById('clearStoreModal');
    const addMultipleStoreModal = document.getElementById('addMultipleStoreModal');
    const closeSpans = document.querySelectorAll('.close');
    closeSpans.forEach(span => span.addEventListener('click', closeModals));

    function closeModals() {
        editModal.style.display = 'none';
        removeModal.style.display = 'none';
        clearAllModal.style.display = 'none';
        addTruckerModal.style.display = 'none';
        editTruckerModal.style.display = 'none';
        removeTruckerModal.style.display = 'none';
        clearTruckerModal.style.display = 'none';
        addMultipleTruckerModal.style.display = 'none';
        addStoreModal.style.display = 'none';
        editStoreModal.style.display = 'none';
        removeStoreModal.style.display = 'none';
        clearStoreModal.style.display = 'none';
        addMultipleStoreModal.style.display = 'none';
    }

    window.addEventListener('click', (e) => {
        if ([editModal, removeModal, clearAllModal, addTruckerModal, editTruckerModal, removeTruckerModal, clearTruckerModal, addMultipleTruckerModal, addStoreModal, editStoreModal, removeStoreModal, clearStoreModal, addMultipleStoreModal].includes(e.target)) {
            closeModals();
        }
    });

    // Edit log
    let currentLogId;
    function openEditModal(e) {
        currentLogId = parseInt(e.target.dataset.id);
        const log = logs.find(l => l.id === currentLogId);
        document.getElementById('editDateReceived').value = log.dateReceived;
        if (['DREAM', 'LLEYTON', 'PCL', 'FAST'].includes(log.trucker)) {
            editTruckerSelect.value = log.trucker;
            editTruckerOther.style.display = 'none';
        } else {
            editTruckerSelect.value = 'Others';
            editTruckerOther.style.display = 'block';
            document.getElementById('editTruckerInput').value = log.trucker;
        }
        document.getElementById('editPlateNo').value = log.plateNo;
        document.getElementById('editInvoice').value = log.invoice;
        document.getElementById('editStoreCode').value = log.storeCode;
        document.getElementById('editStoreName').value = log.storeName;
        document.getElementById('editSku').value = log.sku;
        document.getElementById('editQty').value = log.qty;
        if (['C.Datingaling', 'A. Gonzales', 'C. Factor'].includes(log.boCheckBy)) {
            editBoCheckBySelect.value = log.boCheckBy;
            editBoOther.style.display = 'none';
        } else if (log.boCheckBy) {
            editBoCheckBySelect.value = 'Others';
            editBoOther.style.display = 'block';
            document.getElementById('editBoInput').value = log.boCheckBy;
        } else {
            editBoCheckBySelect.value = '';
            editBoOther.style.display = 'none';
        }
        document.getElementById('editRemarks').value = log.remarks;
        editModal.style.display = 'block';
    }

    const editForm = document.getElementById('editForm');
    editForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const entry = getEntryData(true);
        if (!entry) return;
        const index = logs.findIndex(l => l.id === currentLogId);
        logs[index] = {id: currentLogId, ...entry};
        localStorage.setItem('logs', JSON.stringify(logs));
        updateTruckerData(entry.plateNo, entry.trucker);
        updateStoresData(entry.storeCode, entry.storeName);
        closeModals();
        renderLogs();
    });

    function getEntryData(isEdit) {
        const prefix = isEdit ? 'edit' : '';
        const dateReceivedId = prefix + 'DateReceived';
        const truckerSelectId = prefix + 'TruckerSelect';
        const truckerInputId = prefix + 'TruckerInput';
        const plateNoId = prefix + 'PlateNo';
        const invoiceId = prefix + 'Invoice';
        const storeCodeId = prefix + 'StoreCode';
        const storeNameId = prefix + 'StoreName';
        const skuId = prefix + 'Sku';
        const qtyId = prefix + 'Qty';
        const boCheckBySelectId = prefix + 'BoCheckBySelect';
        const boInputId = prefix + 'BoInput';
        const remarksId = prefix + 'Remarks';

        const dateReceived = document.getElementById(dateReceivedId).value;
        const truckerSel = document.getElementById(truckerSelectId).value;
        const truckerInput = document.getElementById(truckerInputId);
        const trucker = truckerSel === 'Others' ? (truckerInput ? truckerInput.value : '') : truckerSel;
        const plateNo = document.getElementById(plateNoId).value;
        const invoice = document.getElementById(invoiceId).value;
        const storeCode = document.getElementById(storeCodeId).value;
        const storeName = document.getElementById(storeNameId).value;
        const sku = document.getElementById(skuId).value;
        const qty = document.getElementById(qtyId).value;
        const boCheckBySel = document.getElementById(boCheckBySelectId).value;
        const boInput = document.getElementById(boInputId);
        const boCheckBy = boCheckBySel === 'Others' ? (boInput ? boInput.value : '') : boCheckBySel;
        const remarks = document.getElementById(remarksId).value;

        if (!dateReceived || !trucker || !plateNo || !invoice || !storeCode || !storeName || !sku || !qty) {
            return null;
        }

        return {dateReceived, trucker, plateNo, invoice, storeCode, storeName, sku, qty, boCheckBy: boCheckBy || '', remarks};
    }

    // Remove log
    let currentRemoveId;
    function openRemoveModal(e) {
        currentRemoveId = parseInt(e.target.dataset.id);
        removeModal.style.display = 'block';
    }

    document.getElementById('cancelRemove').addEventListener('click', closeModals);
    document.getElementById('confirmRemove').addEventListener('click', () => {
        logs = logs.filter(l => l.id !== currentRemoveId);
        localStorage.setItem('logs', JSON.stringify(logs));
        closeModals();
        renderLogs();
    });

    // Clear all logs
    document.getElementById('clearAllData').addEventListener('click', () => {
        clearAllModal.style.display = 'block';
    });
    document.getElementById('cancelClearAll').addEventListener('click', closeModals);
    document.getElementById('confirmClearAll').addEventListener('click', () => {
        logs = [];
        localStorage.setItem('logs', JSON.stringify(logs));
        closeModals();
        renderLogs();
    });

    // Search
    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', () => {
        const term = searchInput.value.toLowerCase();
        const rows = document.querySelectorAll('#logTable tbody tr');
        rows.forEach(row => {
            const text = Array.from(row.querySelectorAll('td')).slice(0, -1).map(td => td.textContent.toLowerCase()).join(' ');
            row.style.display = text.includes(term) ? '' : 'none';
        });
    });

    // Sort
    const ths = document.querySelectorAll('#logTable th[data-sort]');
    ths.forEach(th => {
        th.addEventListener('click', () => {
            const key = th.dataset.sort;
            const asc = th.classList.toggle('asc');
            th.classList.toggle('desc', !asc);
            ths.forEach(other => { if (other !== th) other.classList.remove('asc', 'desc'); });
            logs.sort((a, b) => {
                let va = a[key], vb = b[key];
                if (key === 'dateReceived') {
                    va = new Date(va);
                    vb = new Date(vb);
                }
                if (key === 'qty') { va = parseInt(va); vb = parseInt(vb); }
                return asc ? (va > vb ? 1 : (va < vb ? -1 : 0)) : (va < vb ? 1 : (va > vb ? -1 : 0));
            });
            renderLogs();
        });
    });

    // Export to Excel
    document.getElementById('exportExcel').addEventListener('click', () => {
        const wb = XLSX.utils.book_new();
        const ws_data = [["Date Received", "Trucker", "Plate No.", "Invoice #", "Store Code", "Store Name", "SKU", "Qty", "Received By", "Remarks"]];
        let sortedLogs = [...logs];
        sortedLogs.sort((a, b) => {
            let cmp = new Date(a.dateReceived) - new Date(b.dateReceived);
            if (cmp !== 0) return cmp;
            cmp = a.trucker.localeCompare(b.trucker);
            if (cmp !== 0) return cmp;
            cmp = a.plateNo.localeCompare(b.plateNo);
            if (cmp !== 0) return cmp;
            cmp = a.invoice.localeCompare(b.invoice);
            if (cmp !== 0) return cmp;
            cmp = a.storeCode.localeCompare(b.storeCode);
            if (cmp !== 0) return cmp;
            cmp = a.storeName.localeCompare(b.storeName);
            if (cmp !== 0) return cmp;
            cmp = a.boCheckBy.localeCompare(b.boCheckBy);
            if (cmp !== 0) return cmp;
            cmp = a.remarks.localeCompare(b.remarks);
            if (cmp !== 0) return cmp;
            return 0;
        });

        const groups = [];
        let currentGroup = [];
        sortedLogs.forEach(log => {
            if (currentGroup.length === 0 || compareCommon(currentGroup[0], log)) {
                currentGroup.push(log);
            } else {
                groups.push(currentGroup);
                currentGroup = [log];
            }
        });
        if (currentGroup.length > 0) groups.push(currentGroup);

        groups.forEach(group => {
            const first = group[0];
            const [yyyy, mm, dd] = first.dateReceived.split('-');
            const formattedDate = `${mm}/${dd}/${yyyy.slice(2)}`;
            ws_data.push([formattedDate, first.trucker, first.plateNo, first.invoice, first.storeCode, first.storeName, group[0].sku, group[0].qty, first.boCheckBy, first.remarks]);
            for (let i = 1; i < group.length; i++) {
                ws_data.push(['', '', '', '', '', '', group[i].sku, group[i].qty, '', '']);
            }
        });
        const ws = XLSX.utils.aoa_to_sheet(ws_data);
        XLSX.utils.book_append_sheet(wb, ws, "Logs");
        const now = new Date();
        const dateStr = now.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: '2-digit' });
        const timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        const filename = `VUELTO AND REDEL - ${dateStr} ${timeStr}.xlsx`;
        XLSX.writeFile(wb, filename);
    });

    // Render trucker data
    function renderTruckerData() {
        truckerData = localStorage.getItem('truckerData') ? JSON.parse(localStorage.getItem('truckerData')) : [];
        const tbody = document.querySelector('#truckerTable tbody');
        tbody.innerHTML = '';
        truckerData.forEach((data, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${data.plateNo}</td>
                <td>${data.trucker}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Add trucker data
    document.getElementById('addTruckerData').addEventListener('click', () => {
        addTruckerModal.style.display = 'block';
    });

    const addTruckerForm = document.getElementById('addTruckerForm');
    addTruckerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const plate = document.getElementById('addTruckerPlate').value;
        const sel = document.getElementById('addTruckerTruckerSelect').value;
        const truckerInput = document.getElementById('addTruckerTruckerInput');
        const trucker = sel === 'Others' ? (truckerInput ? truckerInput.value : '') : sel;
        if (!plate || !trucker) {
            return;
        }
        truckerData.push({plateNo: plate, trucker});
        localStorage.setItem('truckerData', JSON.stringify(truckerData));
        addTruckerForm.reset();
        addTruckerTruckerOther.style.display = 'none';
        closeModals();
        renderTruckerData();
    });

    // Edit trucker
    let currentTruckerIndex;
    let originalPlate;
    function openEditTruckerModal(e) {
        currentTruckerIndex = parseInt(e.target.dataset.index);
        const data = truckerData[currentTruckerIndex];
        originalPlate = data.plateNo;
        document.getElementById('editTruckerPlate').value = data.plateNo;
        if (['DREAM', 'LLEYTON', 'PCL', 'FAST'].includes(data.trucker)) {
            editTruckerTruckerSelect.value = data.trucker;
            editTruckerTruckerOther.style.display = 'none';
        } else {
            editTruckerTruckerSelect.value = 'Others';
            editTruckerTruckerOther.style.display = 'block';
            document.getElementById('editTruckerTruckerInput').value = data.trucker;
        }
        editTruckerModal.style.display = 'block';
    }

    const editTruckerForm = document.getElementById('editTruckerForm');
    editTruckerForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newPlate = document.getElementById('editTruckerPlate').value;
        const sel = editTruckerTruckerSelect.value;
        const truckerInput = document.getElementById('editTruckerTruckerInput');
        const trucker = sel === 'Others' ? (truckerInput ? truckerInput.value : '') : sel;
        if (!newPlate || !trucker) {
            return;
        }
        truckerData[currentTruckerIndex].plateNo = newPlate;
        truckerData[currentTruckerIndex].trucker = trucker;
        localStorage.setItem('truckerData', JSON.stringify(truckerData));
        closeModals();
        renderTruckerData();
    });

    // Remove trucker
    function openRemoveTruckerModal(e) {
        currentTruckerIndex = parseInt(e.target.dataset.index);
        removeTruckerModal.style.display = 'block';
    }

    document.getElementById('cancelRemoveTrucker').addEventListener('click', closeModals);
    document.getElementById('confirmRemoveTrucker').addEventListener('click', () => {
        truckerData.splice(currentTruckerIndex, 1);
        localStorage.setItem('truckerData', JSON.stringify(truckerData));
        closeModals();
        renderTruckerData();
    });

    // Clear all trucker data
    document.getElementById('clearTruckerData').addEventListener('click', () => {
        clearTruckerModal.style.display = 'block';
    });
    document.getElementById('cancelClearTrucker').addEventListener('click', closeModals);
    document.getElementById('confirmClearTrucker').addEventListener('click', () => {
        truckerData = [];
        localStorage.setItem('truckerData', JSON.stringify(truckerData));
        closeModals();
        renderTruckerData();
    });

    // Add multiple trucker data
    document.getElementById('addMultipleTruckerData').addEventListener('click', () => {
        addMultipleTruckerModal.style.display = 'block';
        document.querySelector('#multipleTruckerTable tbody').innerHTML = '';
        // Optionally add one row: addRowToMultiple();
    });

    const addMultipleRow = document.getElementById('addMultipleRow');
    addMultipleRow.addEventListener('click', addRowToMultiple);

    function addRowToMultiple() {
        const tbody = document.querySelector('#multipleTruckerTable tbody');
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input type="text" class="multi-plate" placeholder="Plate No." autocomplete="off"></td>
            <td>
                <select class="multi-trucker-select">
                    <option value="">Select Trucker</option>
                    <option value="DREAM">DREAM</option>
                    <option value="LLEYTON">LLEYTON</option>
                    <option value="PCL">PCL</option>
                    <option value="FAST">FAST</option>
                    <option value="Others">Others</option>
                </select>
                <div class="multi-trucker-other" style="display:none; margin-top:5px;">
                    <input type="text" class="multi-trucker-input" placeholder="Specify Other">
                </div>
            </td>
        `;
        tbody.appendChild(tr);
        const select = tr.querySelector('.multi-trucker-select');
        const otherDiv = tr.querySelector('.multi-trucker-other');
        select.addEventListener('change', () => {
            otherDiv.style.display = select.value === 'Others' ? 'block' : 'none';
        });
        tr.querySelector('.multi-plate').addEventListener('input', (e) => {
            e.target.value = e.target.value.toUpperCase();
        });
    }

    const pasteMultipleData = document.getElementById('pasteMultipleData');
    pasteMultipleData.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            const lines = text.trim().split('\n');
            lines.forEach(line => {
                const parts = line.split(/[\t,]/);
                if (parts.length >= 2) {
                    const plate = parts[0].trim().toUpperCase();
                    let trucker = parts.slice(1).join(',').trim(); // if trucker has comma
                    if (plate && trucker) {
                        addRowToMultiple();
                        const rows = document.querySelectorAll('#multipleTruckerTable tbody tr');
                        const lastRow = rows[rows.length - 1];
                        lastRow.querySelector('.multi-plate').value = plate;
                        const select = lastRow.querySelector('.multi-trucker-select');
                        const otherDiv = lastRow.querySelector('.multi-trucker-other');
                        const otherInput = lastRow.querySelector('.multi-trucker-input');
                        const truckerUpper = trucker.toUpperCase();
                        if (['DREAM', 'LLEYTON', 'PCL', 'FAST'].includes(truckerUpper)) {
                            select.value = truckerUpper;
                        } else {
                            select.value = 'Others';
                            otherDiv.style.display = 'block';
                            otherInput.value = trucker;
                        }
                    }
                }
            });
        } catch (err) {
            alert('Failed to read clipboard. Please paste manually.');
        }
    });

    const saveMultipleTruckers = document.getElementById('saveMultipleTruckers');
    saveMultipleTruckers.addEventListener('click', () => {
        const rows = document.querySelectorAll('#multipleTruckerTable tbody tr');
        let newData = [];
        let valid = true;
        let plates = truckerData.map(d => d.plateNo);
        rows.forEach(row => {
            const plate = row.querySelector('.multi-plate').value.trim();
            const sel = row.querySelector('.multi-trucker-select').value;
            const input = row.querySelector('.multi-trucker-input');
            const trucker = sel === 'Others' ? (input ? input.value.trim() : '') : sel;
            if (plate && trucker) {
                newData.push({plateNo: plate, trucker});
            }
        });
        if (!valid) return;
        if (newData.length > 0) {
            truckerData = [...truckerData, ...newData];
            localStorage.setItem('truckerData', JSON.stringify(truckerData));
            renderTruckerData();
        }
        closeModals();
    });

    // Inline edit for logs
    const toggleEditLogs = document.getElementById('toggleEditLogs');
    toggleEditLogs.addEventListener('click', () => {
        isEditMode = !isEditMode;
        if (isEditMode) {
            toggleEditLogs.textContent = 'Save';
            document.getElementById('logTable').classList.add('edit-mode');
            renderLogsEdit();
        } else {
            toggleEditLogs.textContent = 'Edit';
            document.getElementById('logTable').classList.remove('edit-mode');
            saveLogsFromTable();
            renderLogs();
        }
    });

    function formatDate(iso) {
        const [yyyy, mm, dd] = iso.split('-');
        return `${mm}/${dd}/${yyyy}`;
    }

    function renderLogsEdit() {
        logs = localStorage.getItem('logs') ? JSON.parse(localStorage.getItem('logs')) : [];
        logs.sort((a, b) => {
            let cmp = new Date(a.dateReceived) - new Date(b.dateReceived);
            if (cmp !== 0) return cmp;
            cmp = a.trucker.localeCompare(b.trucker);
            if (cmp !== 0) return cmp;
            cmp = a.plateNo.localeCompare(b.plateNo);
            if (cmp !== 0) return cmp;
            cmp = a.invoice.localeCompare(b.invoice);
            if (cmp !== 0) return cmp;
            cmp = a.storeCode.localeCompare(b.storeCode);
            if (cmp !== 0) return cmp;
            cmp = a.storeName.localeCompare(b.storeName);
            if (cmp !== 0) return cmp;
            cmp = a.boCheckBy.localeCompare(b.boCheckBy);
            if (cmp !== 0) return cmp;
            cmp = a.remarks.localeCompare(b.remarks);
            if (cmp !== 0) return cmp;
            return 0;
        });

        const tbody = document.querySelector('#logTable tbody');
        tbody.innerHTML = '';
        logs.forEach(log => {
            const tr = document.createElement('tr');
            tr.dataset.id = log.id;
            const dateTd = document.createElement('td');
            dateTd.innerHTML = `<input type="text" value="${formatDate(log.dateReceived)}">`;
            tr.appendChild(dateTd);
            const truckerTd = document.createElement('td');
            truckerTd.innerHTML = `<input type="text" value="${log.trucker}">`;
            tr.appendChild(truckerTd);
            const plateTd = document.createElement('td');
            plateTd.innerHTML = `<input type="text" value="${log.plateNo}">`;
            tr.appendChild(plateTd);
            const invoiceTd = document.createElement('td');
            invoiceTd.innerHTML = `<input type="text" value="${log.invoice}">`;
            tr.appendChild(invoiceTd);
            const storeCodeTd = document.createElement('td');
            storeCodeTd.innerHTML = `<input type="text" value="${log.storeCode}">`;
            tr.appendChild(storeCodeTd);
            const storeNameTd = document.createElement('td');
            storeNameTd.innerHTML = `<input type="text" value="${log.storeName}">`;
            tr.appendChild(storeNameTd);
            const skuTd = document.createElement('td');
            skuTd.innerHTML = `<input type="text" value="${log.sku}">`;
            tr.appendChild(skuTd);
            const qtyTd = document.createElement('td');
            qtyTd.innerHTML = `<input type="number" value="${log.qty}">`;
            tr.appendChild(qtyTd);
            const boTd = document.createElement('td');
            boTd.innerHTML = `<input type="text" value="${log.boCheckBy}">`;
            tr.appendChild(boTd);
            const remarksTd = document.createElement('td');
            remarksTd.innerHTML = `<input type="text" value="${log.remarks}">`;
            tr.appendChild(remarksTd);
            tbody.appendChild(tr);
        });
    }

    function saveLogsFromTable() {
        const rows = document.querySelectorAll('#logTable tbody tr');
        const newLogs = [];
        rows.forEach(row => {
            const id = parseInt(row.dataset.id);
            const inputs = row.querySelectorAll('input');
            const dateStr = inputs[0].value;
            let dateReceived = '';
            if (dateStr) {
                const parts = dateStr.split('/');
                if (parts.length === 3) {
                    let mm = parts[0].padStart(2, '0');
                    let dd = parts[1].padStart(2, '0');
                    let yyyy = parts[2];
                    if (yyyy.length === 2) yyyy = '20' + yyyy;
                    dateReceived = `${yyyy}-${mm}-${dd}`;
                } else {
                    dateReceived = dateStr;
                }
            }
            const trucker = inputs[1].value;
            const plateNo = inputs[2].value;
            const invoice = inputs[3].value;
            const storeCode = inputs[4].value;
            const storeName = inputs[5].value;
            const sku = inputs[6].value;
            const qty = inputs[7].value;
            const boCheckBy = inputs[8].value;
            const remarks = inputs[9].value;
            if (dateReceived && trucker && plateNo && invoice && storeCode && storeName && sku && qty) {
                newLogs.push({ id, dateReceived, trucker, plateNo, invoice, storeCode, storeName, sku, qty, boCheckBy, remarks });
            } else {
                // Keep original if invalid to prevent loss
                const original = logs.find(l => l.id === id);
                if (original) {
                    newLogs.push(original);
                }
            }
        });
        logs = newLogs;
        localStorage.setItem('logs', JSON.stringify(logs));
    }

    // Inline edit for truckers
    const toggleEditTruckers = document.getElementById('toggleEditTruckers');
    toggleEditTruckers.addEventListener('click', () => {
        isTruckerEdit = !isTruckerEdit;
        if (isTruckerEdit) {
            toggleEditTruckers.textContent = 'Save';
            document.getElementById('truckerTable').classList.add('edit-mode');
            renderTruckerEdit();
        } else {
            toggleEditTruckers.textContent = 'Edit';
            document.getElementById('truckerTable').classList.remove('edit-mode');
            saveTruckersFromTable();
            renderTruckerData();
        }
    });

    function renderTruckerEdit() {
        truckerData = localStorage.getItem('truckerData') ? JSON.parse(localStorage.getItem('truckerData')) : [];
        const tbody = document.querySelector('#truckerTable tbody');
        tbody.innerHTML = '';
        truckerData.forEach((data, index) => {
            const tr = document.createElement('tr');
            tr.dataset.index = index;
            const plateTd = document.createElement('td');
            plateTd.innerHTML = `<input type="text" value="${data.plateNo}">`;
            tr.appendChild(plateTd);
            const truckerTd = document.createElement('td');
            truckerTd.innerHTML = `<input type="text" value="${data.trucker}">`;
            tr.appendChild(truckerTd);
            tbody.appendChild(tr);
        });
    }

    function saveTruckersFromTable() {
        const rows = document.querySelectorAll('#truckerTable tbody tr');
        const newData = [];
        rows.forEach(row => {
            const inputs = row.querySelectorAll('input');
            const plateNo = inputs[0].value.toUpperCase();
            const trucker = inputs[1].value;
            if (plateNo && trucker) {
                newData.push({plateNo, trucker});
            } else {
                // Keep original if invalid
                const index = parseInt(row.dataset.index);
                const original = truckerData[index];
                if (original) {
                    newData.push(original);
                }
            }
        });
        truckerData = newData;
        localStorage.setItem('truckerData', JSON.stringify(truckerData));
    }

    // Inline edit for stores
    const toggleEditStores = document.getElementById('toggleEditStores');
    toggleEditStores.addEventListener('click', () => {
        isStoresEdit = !isStoresEdit;
        if (isStoresEdit) {
            toggleEditStores.textContent = 'Save';
            document.getElementById('storesTable').classList.add('edit-mode');
            renderStoresEdit();
        } else {
            toggleEditStores.textContent = 'Edit';
            document.getElementById('storesTable').classList.remove('edit-mode');
            saveStoresFromTable();
            renderStoresData();
        }
    });

    function renderStoresEdit() {
        storesData = localStorage.getItem('storesData') ? JSON.parse(localStorage.getItem('storesData')) : [];
        const tbody = document.querySelector('#storesTable tbody');
        tbody.innerHTML = '';
        storesData.forEach((data, index) => {
            const tr = document.createElement('tr');
            tr.dataset.index = index;
            const codeTd = document.createElement('td');
            codeTd.innerHTML = `<input type="text" value="${data.storeCode}">`;
            tr.appendChild(codeTd);
            const nameTd = document.createElement('td');
            nameTd.innerHTML = `<input type="text" value="${data.storeName}">`;
            tr.appendChild(nameTd);
            tbody.appendChild(tr);
        });
    }

    function saveStoresFromTable() {
        const rows = document.querySelectorAll('#storesTable tbody tr');
        const newData = [];
        rows.forEach(row => {
            const inputs = row.querySelectorAll('input');
            const storeCode = inputs[0].value.toUpperCase();
            const storeName = inputs[1].value;
            if (storeCode && storeName) {
                newData.push({storeCode, storeName});
            } else {
                // Keep original if invalid
                const index = parseInt(row.dataset.index);
                const original = storesData[index];
                if (original) {
                    newData.push(original);
                }
            }
        });
        storesData = newData;
        localStorage.setItem('storesData', JSON.stringify(storesData));
    }

    // Render stores data
    function renderStoresData() {
        storesData = localStorage.getItem('storesData') ? JSON.parse(localStorage.getItem('storesData')) : [];
        const tbody = document.querySelector('#storesTable tbody');
        tbody.innerHTML = '';
        storesData.forEach((data, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${data.storeCode}</td>
                <td>${data.storeName}</td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Add store data
    document.getElementById('addStoreData').addEventListener('click', () => {
        addStoreModal.style.display = 'block';
    });

    const addStoreForm = document.getElementById('addStoreForm');
    addStoreForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const code = document.getElementById('addStoreCode').value;
        const name = document.getElementById('addStoreName').value;
        if (!code || !name) {
            return;
        }
        storesData.push({storeCode: code, storeName: name});
        localStorage.setItem('storesData', JSON.stringify(storesData));
        addStoreForm.reset();
        closeModals();
        renderStoresData();
    });

    // Edit store
    let currentStoreIndex;
    let originalCode;
    function openEditStoreModal(e) {
        currentStoreIndex = parseInt(e.target.dataset.index);
        const data = storesData[currentStoreIndex];
        originalCode = data.storeCode;
        document.getElementById('editStoreCode').value = data.storeCode;
        document.getElementById('editStoreName').value = data.storeName;
        editStoreModal.style.display = 'block';
    }

    const editStoreForm = document.getElementById('editStoreForm');
    editStoreForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newCode = document.getElementById('editStoreCode').value;
        const newName = document.getElementById('editStoreName').value;
        if (!newCode || !newName) {
            return;
        }
        storesData[currentStoreIndex].storeCode = newCode;
        storesData[currentStoreIndex].storeName = newName;
        localStorage.setItem('storesData', JSON.stringify(storesData));
        closeModals();
        renderStoresData();
    });

    // Remove store
    function openRemoveStoreModal(e) {
        currentStoreIndex = parseInt(e.target.dataset.index);
        removeStoreModal.style.display = 'block';
    }

    document.getElementById('cancelRemoveStore').addEventListener('click', closeModals);
    document.getElementById('confirmRemoveStore').addEventListener('click', () => {
        storesData.splice(currentStoreIndex, 1);
        localStorage.setItem('storesData', JSON.stringify(storesData));
        closeModals();
        renderStoresData();
    });

    // Clear all store data
    document.getElementById('clearStoreData').addEventListener('click', () => {
        clearStoreModal.style.display = 'block';
    });
    document.getElementById('cancelClearStore').addEventListener('click', closeModals);
    document.getElementById('confirmClearStore').addEventListener('click', () => {
        storesData = [];
        localStorage.setItem('storesData', JSON.stringify(storesData));
        closeModals();
        renderStoresData();
    });

    // Add multiple store data
    document.getElementById('addMultipleStoreData').addEventListener('click', () => {
        addMultipleStoreModal.style.display = 'block';
        document.querySelector('#multipleStoreTable tbody').innerHTML = '';
    });

    const addMultipleStoreRow = document.getElementById('addMultipleStoreRow');
    addMultipleStoreRow.addEventListener('click', addRowToMultipleStore);

    function addRowToMultipleStore() {
        const tbody = document.querySelector('#multipleStoreTable tbody');
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><input type="number" class="multi-store-code" placeholder="Store Code" autocomplete="off"></td>
            <td><input type="text" class="multi-store-name" placeholder="Store Name" autocomplete="off"></td>
        `;
        tbody.appendChild(tr);
    }

    const pasteMultipleStoreData = document.getElementById('pasteMultipleStoreData');
    pasteMultipleStoreData.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            const lines = text.trim().split('\n');
            lines.forEach(line => {
                const parts = line.split(/[\t,]/);
                if (parts.length >= 2) {
                    const code = parts[0].trim();
                    let name = parts.slice(1).join(',').trim();
                    if (code && name) {
                        addRowToMultipleStore();
                        const rows = document.querySelectorAll('#multipleStoreTable tbody tr');
                        const lastRow = rows[rows.length - 1];
                        lastRow.querySelector('.multi-store-code').value = code;
                        lastRow.querySelector('.multi-store-name').value = name;
                    }
                }
            });
        } catch (err) {
            alert('Failed to read clipboard. Please paste manually.');
        }
    });

    const saveMultipleStores = document.getElementById('saveMultipleStores');
    saveMultipleStores.addEventListener('click', () => {
        const rows = document.querySelectorAll('#multipleStoreTable tbody tr');
        let newData = [];
        let valid = true;
        let codes = storesData.map(d => d.storeCode);
        rows.forEach(row => {
            const code = row.querySelector('.multi-store-code').value.trim();
            const name = row.querySelector('.multi-store-name').value.trim();
            if (code && name) {
                newData.push({storeCode: code, storeName: name});
            }
        });
        if (!valid) return;
        if (newData.length > 0) {
            storesData = [...storesData, ...newData];
            localStorage.setItem('storesData', JSON.stringify(storesData));
            renderStoresData();
        }
        closeModals();
    });

    // Store code lookup for store name - real-time on input
    storeCode.addEventListener('input', () => lookupStore(storeCode.value));
    editStoreCode.addEventListener('input', () => lookupStore(editStoreCode.value, true));

    function lookupStore(code, isEdit = false) {
        const found = storesData.find(d => d.storeCode === code);
        const storeNameId = isEdit ? 'editStoreName' : 'storeName';
        if (found && code) {
            document.getElementById(storeNameId).value = found.storeName;
        } else {
            document.getElementById(storeNameId).value = '';
        }
    }

    // Update stores data
    function updateStoresData(code, name) {
        if (!code || !name) return;
        const foundIndex = storesData.findIndex(d => d.storeCode === code);
        if (foundIndex === -1) {
            storesData.push({storeCode: code, storeName: name});
        } else {
            storesData[foundIndex].storeName = name;
        }
        localStorage.setItem('storesData', JSON.stringify(storesData));
    }
});