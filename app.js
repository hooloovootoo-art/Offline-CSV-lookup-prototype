const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("licenseSearch");
const lastUpdatedElement = document.getElementById("lastUpdated");

getLastUpdated(function(timestamp) {
    if (timestamp) {
        const date = new Date(timestamp);

        lastUpdatedElement.textContent =
            "Data last updated: " + date.toLocaleString();
    } else {
        lastUpdatedElement.textContent =
            "Data last updated: Not yet updated";
    }
});

const searchResults = document.getElementById("searchResults");

function normalizeName(name) {
    return name
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]/g, "");
}

searchForm.addEventListener("submit", function(event) {
    event.preventDefault();

    const searchText = normalizeName(searchInput.value);

  getLicenses(function (storedLicenses) {
    if (storedLicenses.length === 0) {
      searchResults.innerHTML =
          '<p class="database-warning">No license data available. Connect to the internet and update the database.</p>';
        return;
    }
        const matches = storedLicenses.filter(function(license) {
            return (
                normalizeName(license.name).includes(searchText) ||
                (license.licenseNumber || "").toLowerCase().includes(
                    searchInput.value.toLowerCase().trim()
                )
            );
        });

        searchResults.innerHTML = "";

        if (matches.length === 0) {
            searchResults.textContent = "No matching licenses found.";
            return;
        }

        matches.forEach(function(license) {
            const result = document.createElement("div");

            const name = document.createElement("h3");
            name.textContent = license.name;

            const number = document.createElement("p");
            number.textContent = "License: " + license.licenseNumber;

            const profession = document.createElement("p");
            profession.textContent = "Profession: " + license.profession;

            const status = document.createElement("p");
            status.textContent = "Status: " + license.status;

            if (license.status === "Active") {
                status.classList.add("status-active");
            } else if (license.status === "Expired") {
                status.classList.add("status-expired");
            }

            result.append(name, number, profession, status);
            searchResults.appendChild(result);
        });
    });
});

if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./service-worker.js")
        .then(function() {
            console.log("Service worker registered.");
        })
        .catch(function(error) {
            console.error("Service worker error:", error);
        });
}
const updateButton = document.getElementById("updateDatabase");
const updateStatus = document.getElementById("updateStatus");
function showUpdateStatus(message, isError) {
    updateStatus.textContent = message;
    updateStatus.classList.toggle("database-warning", isError);
}
updateButton.addEventListener("click", function() {
    updateButton.disabled = true;
    updateStatus.textContent = "Downloading license records...";

    fetch("./sample-licenses.json", { cache: "no-store" })
        .then(function(response) {
            if (!response.ok) {
                throw new Error("Download failed: " + response.status);
            }

            return response.json();
        })
        .then(function(licenses) {
            replaceLicenses(licenses, function(success, result) {
                updateButton.disabled = false;

                if (success) {
                    updateStatus.textContent = "Database updated successfully.";

                    document.getElementById("lastUpdated").textContent =
                        "Data last updated: " +
                        new Date(result).toLocaleString();
                } else {
                    updateStatus.textContent = result;
                }
            });
        })
        .catch(function(error) {
            console.error("Database update error:", error);
            updateButton.disabled = false;
            showUpdateStatus(
                "Update failed. Existing license records were preserved.",
                true
            );
        });
});
