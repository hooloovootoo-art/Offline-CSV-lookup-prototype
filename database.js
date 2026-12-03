
const DB_NAME = "DOPLLicenses";
const DB_VERSION = 3;

// ============================================================
// DATABASE INITIALIZATION
// ============================================================

// Open the database and create stores if they do not exist.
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
    console.error(
        "Database upgrade blocked. Close other tabs using this app."
    );
};


// ============================================================
// SAVE LICENSES
// ============================================================

// Save individual license records.
// Currently used for testing; does not update the timestamp.
function saveLicenses(licenses) {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onsuccess = function(event) {
        const database = event.target.result;
        let transaction;

        try {
            transaction = database.transaction(
                "licenses",
                "readwrite"
            );

            const store = transaction.objectStore("licenses");

            licenses.forEach(function(license) {
                store.put(license);
            });

            transaction.oncomplete = function() {
                console.log("Licenses saved successfully.");
                database.close();
            };

            transaction.onabort = function(event) {
                console.error(
                    "Error saving licenses:",
                    event.target.error
                );
                database.close();
            };
        } catch (error) {
            console.error("Database save error:", error);
            database.close();
        }
    };

    request.onerror = function(event) {
        console.error(
            "Error opening database:",
            event.target.error
        );
    };

    request.onblocked = function() {
        console.error(
            "Database is busy. Close other tabs and try again."
        );
    };
}


// ============================================================
// RETRIEVE LICENSES
// ============================================================

// Retrieve locally stored license records.
//
// callback(licenses, error)
//
// Success: callback(arrayOfLicenses, null)
// Failure: callback(null, errorMessage)
function getLicenses(callback) {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    let finished = false;

    // Prevent the callback from running more than once.
    function finish(licenses, error) {
        if (finished) return;

        finished = true;
        callback(licenses, error);
    }

    request.onsuccess = function(event) {
        const database = event.target.result;
        let transaction;

        try {
            transaction = database.transaction(
                "licenses",
                "readonly"
            );

            const store = transaction.objectStore("licenses");
            const getRequest = store.getAll();

            getRequest.onsuccess = function() {
                finish(getRequest.result, null);
            };

            getRequest.onerror = function(event) {
                console.error(
                    "Error retrieving licenses:",
                    event.target.error
                );

                finish(
                    null,
                    "License records could not be read."
                );
            };

            transaction.onabort = function() {
                finish(
                    null,
                    "License database transaction failed."
                );
            };

            transaction.oncomplete = function() {
                database.close();
            };
        } catch (error) {
            console.error("Database read error:", error);
            database.close();

            finish(
                null,
                "License database is unavailable."
            );
        }
    };

    request.onerror = function(event) {
        console.error(
            "Error opening database:",
            event.target.error
        );

        finish(
            null,
            "License database could not be opened."
        );
    };

    request.onblocked = function() {
        finish(
            null,
            "License database is busy. Close other tabs and try again."
        );
    };
}


// ============================================================
// LAST SUCCESSFUL UPDATE
// ============================================================

// Read the timestamp of the last successful database update.
//
// A null result currently means either no timestamp exists
// or the timestamp could not be read.
// These cases will be separated in a later improvement.
function getLastUpdated(callback) {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onsuccess = function(event) {
        const database = event.target.result;
        let transaction;

        try {
            transaction = database.transaction(
                "metadata",
                "readonly"
            );

            const store = transaction.objectStore("metadata");
            const getRequest = store.get("lastUpdated");

            getRequest.onsuccess = function() {
                callback(getRequest.result || null);
            };

            getRequest.onerror = function(event) {
                console.error(
                    "Error reading update timestamp:",
                    event.target.error
                );
                callback(null);
            };

            transaction.oncomplete = function() {
                database.close();
            };
        } catch (error) {
            console.error("Metadata read error:", error);
            database.close();
            callback(null);
        }
    };

    request.onerror = function(event) {
        console.error(
            "Could not read database update information:",
            event.target.error
        );

        callback(null);
    };

    request.onblocked = function() {
        console.error(
            "Database is busy. Cannot read update timestamp."
        );

        callback(null);
    };
}


// ============================================================
// REPLACE LICENSE DATABASE
// ============================================================

// Validate the downloaded records, then replace the existing
// database in one transaction.
//
// If the transaction fails, IndexedDB rolls back the changes
// so previously stored records remain available.
//
// callback(success, result)
//
// Success: callback(true, timestamp)
// Failure: callback(false, errorMessage)
function replaceLicenses(licenses, callback) {

    // Reject empty or incorrectly formatted downloads.
    if (!Array.isArray(licenses) || licenses.length === 0) {
        callback(false, "No valid license data received.");
        return;
    }

    const seenNumbers = new Set();

    // Validate each record before changing stored data.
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
            callback(
                false,
                "License data failed validation."
            );
            return;
        }

        seenNumbers.add(license.licenseNumber);
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);
    let finished = false;

    function finish(success, result) {
        if (finished) return;

        finished = true;
        callback(success, result);
    }

    request.onsuccess = function(event) {
        const database = event.target.result;
        let transaction;

        try {
            // Both stores are updated atomically.
            transaction = database.transaction(
                ["licenses", "metadata"],
                "readwrite"
            );

            const licenseStore =
                transaction.objectStore("licenses");

            const metadataStore =
                transaction.objectStore("metadata");

            // Clear old records inside the transaction.
            licenseStore.clear();

            // Insert the validated replacement records.
            licenses.forEach(function(license) {
                licenseStore.put(license);
            });

            // This is the download timestamp, not necessarily
            // the date the source records were published.
            const timestamp = new Date().toISOString();

            metadataStore.put(timestamp, "lastUpdated");

            // Only report success after the transaction commits.
            transaction.oncomplete = function() {
                database.close();
                finish(true, timestamp);
            };

            transaction.onabort = function(event) {
                console.error(
                    "Database update transaction failed:",
                    event.target.error
                );

                database.close();

                finish(
                    false,
                    "Database update failed. Existing records were preserved."
                );
            };
        } catch (error) {
            console.error("Database update error:", error);

            if (transaction) {
                try {
                    transaction.abort();
                } catch (abortError) {
                    console.error(
                        "Could not abort transaction:",
                        abortError
                    );
                }
            }

            database.close();

            finish(
                false,
                "Database update failed. Existing records were preserved."
            );
        }
    };

    request.onerror = function(event) {
        console.error(
            "Could not open database:",
            event.target.error
        );

        finish(false, "Could not open the database.");
    };

    request.onblocked = function() {
        finish(
            false,
            "Database is busy. Close other tabs and try again."
        );
    };
}
