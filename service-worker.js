
const CACHE_NAME = "dopl-csv-v4";

// Files required to launch the application without internet.
const FILES_TO_CACHE = [
    "./",
    "./index.html",
    "./app.js",
    "./database.js",
    "./csv-parser.js",
    "./styles.css"
];

// INSTALL: Download and cache the application files.
self.addEventListener("install", function(event) {
    event.waitUntil(
        caches.open(CACHE_NAME).then(function(cache) {
            return cache.addAll(FILES_TO_CACHE.map(path => new Request(path, {cache: "reload"})));
        })
    );
});

// ACTIVATE: Remove old versions of the application's cache.
self.addEventListener("activate", function(event) {
    event.waitUntil(
        caches.keys().then(function(cacheNames) {
            return Promise.all(
                cacheNames
                    .filter(function(name) {
                        return name.startsWith("dopl-csv-") &&
                               name !== CACHE_NAME;
                    })
                    .map(function(name) {
                        return caches.delete(name);
                    })
            );
        })
    );
});

// FETCH: Decide whether to use the cache or the network.
self.addEventListener("fetch", function(event) {
    if (event.request.method !== "GET") {
        return;
    }

    const url = new URL(event.request.url);

    // Only handle requests belonging to this application.
    if (url.origin !== self.location.origin) {
        return;
    }

    const appRoot = new URL("./", self.registration.scope);
    const appIndex = new URL("./index.html", appRoot);

    // Serve the cached application for navigation requests,
    // even when the URL contains extra query parameters.
    if (
        event.request.mode === "navigate" &&
        (
            url.pathname === appRoot.pathname ||
            url.pathname === appIndex.pathname
        )
    ) {
        event.respondWith(
            caches.open(CACHE_NAME).then(function(cache) {
                return cache.match(appIndex.href);
            }).then(function(response) {
                return response || fetch(event.request);
            })
        );
        return;
    }

    // Serve other cached application files when available.
    // Otherwise, attempt to download them.
    event.respondWith(
        caches.open(CACHE_NAME).then(function(cache) {
            return cache.match(event.request);
        }).then(function(response) {
            return response || fetch(event.request);
        })
    );
});
