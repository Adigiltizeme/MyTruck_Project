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

// Lectures identiques simultanées (même adresse, même session) : une seule requête réseau,
// partagée par tous les écrans qui la lancent au même moment. Rien n'est gardé après la réponse.
const lecturesEnCours = new Map<string, Promise<Response>>();
const cleLecture = (url: string, init?: RequestInit): string | null => {
    if (init?.method && init.method.toUpperCase() !== 'GET') return null;
    if (init?.body || !/\/api\/v1\//.test(url)) return null;
    const entetes = new Headers(init?.headers);
    return `${url}|${entetes.get('authorization') || ''}|${entetes.get('accept') || ''}`;
};

/** Attend la promesse partagée tout en respectant l'abandon propre à l'appelant */
const avecSignal = (partagee: Promise<Response>, signal?: AbortSignal | null): Promise<Response> => {
    if (!signal) return partagee;
    return Promise.race([
        partagee,
        new Promise<Response>((_, rejeter) => {
            if (signal.aborted) rejeter(signal.reason);
            signal.addEventListener('abort', () => rejeter(signal.reason), { once: true });
        }),
    ]);
};

window.fetch = async function (input: RequestInfo | URL, init?: RequestInit) {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;

    if (estControleSante(url, init)) {
        if (!sante || Date.now() - sante.a > SANTE_MS) {
            // Requête partagée sans le signal d'un appelant (son abandon ne doit pas l'annuler pour les autres)
            const promesse = originalFetch.apply(window, [input, { ...init, signal: undefined }]);
            sante = { promesse, a: Date.now() };
            promesse.catch(() => { sante = null; });
        }
        // Respecter le délai propre à l'appelant (ex. AbortSignal.timeout)
        return avecSignal(sante.promesse.then(r => r.clone()), init?.signal);
    }

    const isOffline = localStorage.getItem('forceOfflineMode') === 'true';
    if (isOffline && !url.startsWith('/') && !url.startsWith(window.location.origin)) {
        const isAllowedDomain = ALLOWED_DOMAINS_OFFLINE.some(domain => url.includes(domain));

        if (!isAllowedDomain && url.includes('api.')) {
            console.log(`🚫 API BLOQUÉE (mode hors ligne): ${init?.method || 'GET'} ${url}`);
            throw new Error(`Mode hors ligne actif - Appel à ${url} non autorisé`);
        }
    }

    const cle = typeof input === 'string' || input instanceof URL ? cleLecture(url, init) : null;
    if (cle) {
        let enCours = lecturesEnCours.get(cle);
        if (!enCours) {
            enCours = originalFetch.apply(window, [input, { ...init, signal: undefined }]);
            lecturesEnCours.set(cle, enCours);
            const liberer = () => { lecturesEnCours.delete(cle); };
            enCours.then(liberer, liberer);
        }
        return avecSignal(enCours.then(r => r.clone()), init?.signal);
    }

    return originalFetch.apply(window, [input, init]);
};
