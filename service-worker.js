const CACHE_NAME = "dopl-lookup-v4";

const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./app.js",
    "./database.js",
    "./styles.css"
];

// Cache application files during installation.
self.addEventListener("fetch", function(event) {
    if (event.request.method !== "GET") {
        return;
    }

    const url = new URL(event.request.url);

    // Database downloads must always use the network.
    if (url.pathname.endsWith("/sample-licenses.json")) {
        event.respondWith(fetch(event.request));
        return;
    }

    // Application files continue using the local cache first.
    event.respondWith(
        caches.match(event.request).then(function(response) {
            return response || fetch(event.request);
        })
    );
});

// Remove outdated application caches.
self.addEventListener("activate", function(event) {
    event.waitUntil(
        caches.keys().then(function(cacheNames) {
            return Promise.all(
                cacheNames
                    .filter(function(name) {
                        return name.startsWith("dopl-lookup-") &&
                               name !== CACHE_NAME;
                    })
                    .map(function(name) {
                        return caches.delete(name);
                    })
            );
        })
    );
});

// Serve cached application files before using the network.
self.addEventListener("fetch", function(event) {
    if (event.request.method !== "GET") {
        return;
    }

    event.respondWith(
        caches.match(event.request).then(function(response) {
            return response || fetch(event.request);
        })
    );
});
