const databaseRequest = indexedDB.open("DOPLLicenses", 1);

databaseRequest.onupgradeneeded = function(event) {
    const database = event.target.result;

    if (!database.objectStoreNames.contains("licenses")) {
        database.createObjectStore("licenses", {
            keyPath: "licenseNumber"
        });
    }
};

databaseRequest.onsuccess = function(event) {
    console.log("DOPL database opened successfully.");
};

databaseRequest.onerror = function(event) {
    console.error("Database error:", event.target.error);
};

databaseRequest.onupgradeneeded = function(event) {
    const database = event.target.result;

    if (!database.objectStoreNames.contains("licenses")) {
        database.createObjectStore("licenses", {
            keyPath: "licenseNumber"
        });
    }
};

databaseRequest.onsuccess = function(event) {
    console.log("DOPL database opened successfully.");
};

databaseRequest.onerror = function(event) {
    console.error("Database error:", event.target.error);
};

function saveLicenses(licenses) {
    const request = indexedDB.open("DOPLLicenses", 1);

    request.onsuccess = function(event) {
        const database = event.target.result;

        const transaction = database.transaction(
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

        transaction.onerror = function(event) {
            console.error("Error saving licenses:", event.target.error);
        };
    };

    request.onerror = function(event) {
        console.error("Error opening database:", event.target.error);
    };
}

function getLicenses(callback) {
    const request = indexedDB.open("DOPLLicenses", 1);

    request.onsuccess = function(event) {
        const database = event.target.result;

        const transaction = database.transaction(
            "licenses",
            "readonly"
        );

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
