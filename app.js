const searchForm = document.getElementById("searchForm");
const searchInput = document.getElementById("licenseSearch");
const dataUpdated = "2026-11-15";

const lastUpdated = document.getElementById("lastUpdated");
lastUpdated.textContent = "Data last updated: " + dataUpdated;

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

    getLicenses(function(storedLicenses) {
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
