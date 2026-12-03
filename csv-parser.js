"use strict";
// Parse comma-separated fields, including quoted commas, newlines and escaped quotes.
function parseCSV(text) {
    text = text.replace(/^\uFEFF/, "");
    const rows = [];
    let row = [], field = "", quoted = false, closed = false;
    function endField() { row.push(field); field = ""; closed = false; }
    function endRow() { endField(); if (row.some(v => v.trim())) rows.push(row); row = []; }
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) {
            if (c === '"') {
                if (text[i+1] === '"') { field += '"'; i++; }
                else { quoted = false; closed = true; }
            } else field += c;
        } else if (c === ',') endField();
        else if (c === '\n' || c === '\r') {
            if (c === '\r' && text[i+1] === '\n') i++;
            endRow();
        } else if (c === '"' && !field && !closed) quoted = true;
        else if (closed || c === '"') throw new Error('Invalid CSV quoting.');
        else field += c;
    }
    if (quoted) throw new Error('Unclosed quoted CSV field.');
    if (field || row.length || closed) endRow();
    return rows;
}
function normalizeName(value) {
    return value.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]/g, '');
}
// Prototype schema: explicit status and separate profession/classification.
function readLicenseReport(text) {
    const rows = parseCSV(text);
    if (rows.length < 2) throw new Error('Report contains no license records.');
    const headers = rows.shift().map(v => v.trim().toLowerCase());
    const required = ['license number','licensee name','dba','profession','classification','license status','report date'];
    if (headers.length !== required.length || required.some(h => !headers.includes(h))) {
        throw new Error('Unexpected report columns. Use the fictional test CSV.');
    }
    const indices = required.map(h => headers.indexOf(h));
    let reportDate;
    const records = rows.map((row, i) => {
        if (row.length !== headers.length) throw new Error('Invalid column count in record ' + (i+1));
        const [licenseNumber,name,dba,profession,classification,status,date] = indices.map(j => row[j].trim());
        if (!licenseNumber || !name || !profession || !status || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date || (reportDate && date !== reportDate)) throw new Error('Invalid or inconsistent data in record ' + (i+1));
        reportDate = date;
        return {licenseNumber,name,dba,profession,classification,status, nameKey:normalizeName(name), dbaKey:normalizeName(dba), numberKey:normalizeName(licenseNumber)};
    });
    return {records, reportDate};
}
