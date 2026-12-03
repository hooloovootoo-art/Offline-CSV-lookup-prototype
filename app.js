"use strict";
const searchForm = document.getElementById('searchForm');
const searchInput = document.getElementById('licenseSearch');
const searchResults = document.getElementById('searchResults');
const lastUpdated = document.getElementById('lastUpdated');
const updateButton = document.getElementById('updateDatabase');
const updateStatus = document.getElementById('updateStatus');
const csvFile = document.getElementById('csvFile');
const searchTiming = document.getElementById('searchTiming');
const clearSearch = document.getElementById('clearSearch');
searchInput.addEventListener('focus', () => searchInput.select());
clearSearch.addEventListener('click', () => {
    searchInput.value = '';
    searchInput.focus();
});
let records = [];
lastUpdated.textContent = 'Checking saved report...';
updateButton.disabled = true;
function message(element, text, error = false, success = false) {
    element.textContent = text;
    element.classList.toggle('database-warning', error);
    element.classList.toggle('update-success', success);
}
updateButton.addEventListener('click', () => csvFile.click());
csvFile.addEventListener('change', async () => {
    const file = csvFile.files[0];
    if (!file) return;
    updateButton.disabled = true;
    message(updateStatus, 'Loading license report...');
    const start = performance.now();
    try {
        const report = readLicenseReport(await file.text());
        message(updateStatus, 'Saving report on this device...');
        await saveReport(report);
        records = report.records;
        lastUpdated.textContent = 'Report dated: ' + report.reportDate;
        searchResults.textContent = '';
        searchResults.classList.remove('database-warning');
        searchTiming.textContent = '';
        message(updateStatus, records.length.toLocaleString() + ' records saved in ' + ((performance.now()-start)/1000).toFixed(2) + ' seconds.', false, true);
    } catch (error) {
        message(updateStatus, 'Load failed: ' + error.message + (records.length ? ' Previous report retained.' : ''), true);
    } finally {
        csvFile.value = '';
        updateButton.disabled = false;
    }
});
searchForm.addEventListener('submit', event => {
    event.preventDefault();
    searchTiming.textContent = '';
    const query = normalizeName(searchInput.value.trim());
    if (!query) { message(searchResults, 'Please enter a name or license number.'); return; }
    if (!records.length) { message(searchResults, 'No license data available. Load a saved CSV report.', true); return; }
    searchInput.blur();
    const start = performance.now();
    const matches = records.filter(r => r.nameKey.includes(query) || r.dbaKey.includes(query) || r.numberKey.includes(query));
    message(searchResults, '');
    const fragment = document.createDocumentFragment();
    // Limit DOM work for very broad searches, while reporting total matches.
    for (const r of matches.slice(0,100)) {
        const result = document.createElement('div');
        function add(tag, text, cls) {
            const el = document.createElement(tag); el.textContent = text;
            if (cls) el.classList.add(cls); result.appendChild(el);
        }
        add('h3', r.name);
        if (r.dba) add('p', 'DBA: ' + r.dba);
        add('p', 'License: ' + r.licenseNumber);
        add('p', 'Profession: ' + r.profession);
        if (r.classification) add('p', 'Classification: ' + r.classification);
        add('p', 'Status: ' + r.status, r.status.toLowerCase() === 'active' ? 'status-active' : 'status-expired');
        fragment.appendChild(result);
    }
    searchResults.appendChild(fragment);
    if (!matches.length) searchResults.textContent = 'No matching licenses found in the loaded report.';
    searchTiming.textContent = matches.length.toLocaleString() + ' matches — ' + (performance.now()-start).toFixed(1) + ' ms' + (matches.length > 100 ? '. Showing first 100; refine your search.' : '');
});
async function restoreSavedReport() {
    const start = performance.now();
    try {
        const report = await loadReport();
        if (report) {
            records = report.records;
            lastUpdated.textContent = 'Report dated: ' + report.reportDate;
            message(updateStatus, records.length.toLocaleString() + ' saved records restored in ' + ((performance.now()-start)/1000).toFixed(2) + ' seconds.', false, true);
        } else {
            lastUpdated.textContent = 'No report loaded. Select a saved CSV.';
        }
    } catch (error) {
        lastUpdated.textContent = 'Saved report unavailable.';
        message(updateStatus, 'Restore failed: ' + error.message, true);
    } finally {
        updateButton.disabled = false;
    }
}
restoreSavedReport();
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./service-worker.js').catch(error => console.error('Service worker error:', error));
}
