// Intercepteur fetch : en mode hors ligne forcé, bloque les appels vers les API externes
// (sauf cartographie et images, utiles hors ligne grâce au cache)

const ALLOWED_DOMAINS_OFFLINE = [
    'api.mapbox.com',
    'geocoding.api.mapbox.com',
    'api.cloudinary.com',
    'res.cloudinary.com'
];

const originalFetch = window.fetch;

// Contrôle de disponibilité de l'API (/health) : plusieurs services le lancent au démarrage.
// Une seule requête réseau, réponse réutilisée 15 s par tous les appelants.
const SANTE_MS = 15000;
let sante: { promesse: Promise<Response>; a: number } | null = null;
const estControleSante = (url: string, init?: RequestInit) =>
    (!init?.method || init.method.toUpperCase() === 'GET') && /\/api\/v1\/health(\?|$)/.test(url);

window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

    if (estControleSante(url, init)) {
        if (!sante || Date.now() - sante.a > SANTE_MS) {
            // Requête partagée sans le signal d'un appelant (son abandon ne doit pas l'annuler pour les autres)
            const promesse = originalFetch.apply(window, [input, { ...init, signal: undefined }]);
            sante = { promesse, a: Date.now() };
            promesse.catch(() => { sante = null; });
        }
        const partagee = sante.promesse.then(r => r.clone());
        const signal = init?.signal;
        if (!signal) return partagee;
        // Respecter le délai propre à l'appelant (ex. AbortSignal.timeout)
        return Promise.race([
            partagee,
            new Promise<Response>((_, rejeter) => {
                if (signal.aborted) rejeter(signal.reason);
                signal.addEventListener('abort', () => rejeter(signal.reason), { once: true });
            }),
        ]);
    }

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
