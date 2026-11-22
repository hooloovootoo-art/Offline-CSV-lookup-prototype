const DB_NAME = "DOPLLicenses";
const DB_VERSION = 3;

// Open the database and create missing stores during upgrades.
const databaseRequest = indexedDB.open(DB_NAME, DB_VERSION);

databaseRequest.onupgradeneeded = function(event) {
    const database = event.target.result;

    if (!database.objectStoreNames.contains("licenses")) {
        database.createObjectStore("licenses", {
            keyPath: "licenseNumber"
        });
    }

    if (!database.objectStoreNames.contains("metadata")) {
        database.createObjectStore("metadata");
    }
};

databaseRequest.onsuccess = function(event) {
    console.log("DOPL database opened successfully.");
    event.target.result.close();
};

databaseRequest.onerror = function(event) {
    console.error("Database error:", event.target.error);
};

databaseRequest.onblocked = function() {
    console.error("Database upgrade blocked. Close other tabs using this app.");
};

// Save license records.
function saveLicenses(licenses) {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onsuccess = function(event) {
        const database = event.target.result;
        const transaction = database.transaction("licenses", "readwrite");
        const store = transaction.objectStore("licenses");

        licenses.forEach(function(license) {
            store.put(license);
        });

        transaction.oncomplete = function() {
            console.log("Licenses saved successfully.");
            database.close();
        };

        transaction.onerror = function(event) {
            console.error("Error saving licenses:", event.target.error);
            database.close();
        };
    };

    request.onerror = function(event) {
        console.error("Error opening database:", event.target.error);
    };
}

// Retrieve all locally stored licenses.
function getLicenses(callback) {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onsuccess = function(event) {
        const database = event.target.result;
        const transaction = database.transaction("licenses", "readonly");
        const store = transaction.objectStore("licenses");
        const getRequest = store.getAll();

        getRequest.onsuccess = function() {
            callback(getRequest.result);
        };

        getRequest.onerror = function(event) {
            console.error("Error retrieving licenses:", event.target.error);
        };

        transaction.oncomplete = function() {
            database.close();
        };
    };

    request.onerror = function(event) {
        console.error("Error opening database:", event.target.error);
    };
}

// Read the timestamp of the last successful database update.
function getLastUpdated(callback) {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onsuccess = function(event) {
        const database = event.target.result;
        const transaction = database.transaction("metadata", "readonly");
        const store = transaction.objectStore("metadata");
        const getRequest = store.get("lastUpdated");

        getRequest.onsuccess = function() {
            callback(getRequest.result || null);
        };

        getRequest.onerror = function(event) {
            console.error("Error reading update timestamp:", event.target.error);
            callback(null);
        };

        transaction.oncomplete = function() {
            database.close();
        };
    };

    request.onerror = function(event) {
        console.error("Could not read database update information:", event.target.error);
        callback(null);
    };
}

function replaceLicenses(licenses, callback) {
    if (!Array.isArray(licenses) || licenses.length === 0) {
        callback(false, "No valid license data received.");
        return;
    }

    const seenNumbers = new Set();

    for (const license of licenses) {
        if (
            !license ||
            typeof license.name !== "string" ||
            !license.name.trim() ||
            typeof license.licenseNumber !== "string" ||
            !license.licenseNumber.trim() ||
            typeof license.profession !== "string" ||
            !license.profession.trim() ||
            !["Active", "Expired"].includes(license.status) ||
            seenNumbers.has(license.licenseNumber)
        ) {
            callback(false, "License data failed validation.");
            return;
        }

        seenNumbers.add(license.licenseNumber);
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onsuccess = function(event) {
        const database = event.target.result;

        const transaction = database.transaction(
            ["licenses", "metadata"],
            "readwrite"
        );

        const licenseStore = transaction.objectStore("licenses");
        const metadataStore = transaction.objectStore("metadata");

        licenseStore.clear();

        licenses.forEach(function(license) {
            licenseStore.put(license);
        });

        const timestamp = new Date().toISOString();
        metadataStore.put(timestamp, "lastUpdated");

        transaction.oncomplete = function() {
            database.close();
            callback(true, timestamp);
        };

        transaction.onabort = function() {
            database.close();
            callback(false, "Database update failed. Existing records were preserved.");
        };
    };

    request.onerror = function() {
        callback(false, "Could not open the database.");
    };
}
