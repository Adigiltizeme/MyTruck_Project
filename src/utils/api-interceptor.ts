// Intercepteur fetch : en mode hors ligne forcé, bloque les appels vers les API externes
// (sauf cartographie et images, utiles hors ligne grâce au cache)

const ALLOWED_DOMAINS_OFFLINE = [
    'api.mapbox.com',
    'geocoding.api.mapbox.com',
    'api.cloudinary.com',
    'res.cloudinary.com'
];

const originalFetch = window.fetch;

window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

    const isOffline = localStorage.getItem('forceOfflineMode') === 'true';
    if (isOffline && !url.startsWith('/') && !url.startsWith(window.location.origin)) {
        const isAllowedDomain = ALLOWED_DOMAINS_OFFLINE.some(domain => url.includes(domain));

        if (!isAllowedDomain && url.includes('api.')) {
            console.log(`🚫 API BLOQUÉE (mode hors ligne): ${init?.method || 'GET'} ${url}`);
            throw new Error(`Mode hors ligne actif - Appel à ${url} non autorisé`);
        }
    }

    return originalFetch.apply(window, [input, init]);
};
