"use strict";
// Separate from the original license-number-keyed prototype.
const REPORT_DB = 'DOPLCSVReports';
const REPORT_STORE = 'reports';
// Store batches to avoid cloning one enormous object on mobile devices.
const BATCH_SIZE = 5000;
function openReportDB() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(REPORT_DB, 1);
        request.onupgradeneeded = () => request.result.createObjectStore(REPORT_STORE);
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(new Error('Database busy. Close other application tabs.'));
        request.onsuccess = () => {
            const db = request.result;
            db.onversionchange = () => db.close();
            resolve(db);
        };
    });
}
async function saveReport(report) {
    const db = await openReportDB();
    try {
        await new Promise((resolve, reject) => {
            const tx = db.transaction(REPORT_STORE, 'readwrite');
            tx.oncomplete = () => resolve();
            tx.onabort = () => reject(tx.error || new Error('Save transaction aborted.'));
            const store = tx.objectStore(REPORT_STORE);
            try {
                store.clear();
                let batches = 0;
                for (let i = 0; i < report.records.length; i += BATCH_SIZE) {
                    store.put(report.records.slice(i, i + BATCH_SIZE), batches++);
                }
                store.put({reportDate: report.reportDate, count: report.records.length, batches}, 'metadata');
            } catch (error) {
                tx.abort();
                reject(error);
            }
        });
    } finally { db.close(); }
}
async function loadReport() {
    const db = await openReportDB();
    try {
        return await new Promise((resolve, reject) => {
            const tx = db.transaction(REPORT_STORE, 'readonly');
            const store = tx.objectStore(REPORT_STORE);
            let report = null;
            let failure = null;
            tx.onabort = () => reject(failure || tx.error || new Error('Read transaction aborted.'));
            tx.oncomplete = () => {
                if (report && report.records.length !== report.count) reject(new Error('Saved report incomplete.'));
                else resolve(report);
            };
            const meta = store.get('metadata');
            meta.onsuccess = () => {
                const m = meta.result;
                if (!m) return;
                report = {reportDate: m.reportDate, count: m.count, records: []};
                for (let i = 0; i < m.batches; i++) {
                    const batch = store.get(i);
                    batch.onsuccess = () => {
                        if (!Array.isArray(batch.result)) {
                            failure = new Error('Saved report batch missing.');
                            tx.abort();
                            return;
                        }
                        for (const record of batch.result) report.records.push(record);
                    };
                }
            };
        });
    } finally { db.close(); }
}
