import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { legalService } from '../services/legal.service';
import { LEGAL_ENTITY, LEGAL_REVISION } from '../pages/legal/legal-content';

/**
 * Acceptation des CGU par les comptes magasin : les CGU engagent le magasin (dont la clause de demande d'avis).
 * Fenêtre bloquante tant que la version en vigueur n'est pas acceptée ; case non pré-cochée ; acceptation enregistrée par le serveur.
 * Les admins qui simulent un magasin ne sont pas concernés (rôle réel = originalRole).
 */
export const CguAcceptanceGate: React.FC = () => {
    const { user, logout } = useAuth();
    const location = useLocation();
    const [requise, setRequise] = useState(false);
    const [coche, setCoche] = useState(false);
    const [envoi, setEnvoi] = useState(false);
    const [erreur, setErreur] = useState<string | null>(null);

    const roleReel = user?.originalRole || user?.role;
    const estMagasin = roleReel === 'magasin';

    useEffect(() => {
        if (!estMagasin) {
            setRequise(false);
            return;
        }
        let actif = true;
        legalService.statutCgu()
            .then(s => { if (actif) setRequise(s.acceptationRequise); })
            .catch(() => undefined); // Hors ligne : on redemandera au prochain chargement
        return () => { actif = false; };
    }, [estMagasin, user?.id]);

    // Les pages légales restent lisibles (lien « Lire les CGU » ouvert dans un nouvel onglet)
    if (!requise || location.pathname.startsWith('/legal/')) return null;

    const accepter = async () => {
        setEnvoi(true);
        setErreur(null);
        try {
            await legalService.accepterCgu(LEGAL_REVISION.version);
            setRequise(false);
        } catch (e) {
            setErreur(e instanceof Error && e.message ? e.message : 'Enregistrement impossible, réessayez.');
        } finally {
            setEnvoi(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="cgu-titre">
            <div className="bg-white rounded-lg shadow-xl max-w-lg w-full p-6">
                <h2 id="cgu-titre" className="text-xl font-semibold text-gray-900 mb-3">
                    Conditions générales d'utilisation — version {LEGAL_REVISION.version}
                </h2>
                <p className="text-sm text-gray-700 mb-3">{LEGAL_REVISION.summary}</p>
                <p className="text-sm text-gray-700 mb-4">
                    Pour continuer à utiliser My Truck pour votre magasin, merci de lire et d'accepter les conditions en vigueur.{' '}
                    <a href={`${LEGAL_ENTITY.siteWeb}/legal/cgu`} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">Lire les CGU</a>
                    {' · '}
                    <a href={`${LEGAL_ENTITY.siteWeb}/legal/confidentialite`} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">Politique de confidentialité</a>
                </p>
                <label className="flex items-start gap-2 text-sm text-gray-800 mb-4">
                    <input type="checkbox" className="mt-1" checked={coche} onChange={e => setCoche(e.target.checked)} />
                    <span>J'ai lu et j'accepte les conditions générales d'utilisation au nom de mon magasin.</span>
                </label>
                {erreur && <p className="text-sm text-red-700 mb-3">{erreur}</p>}
                <div className="flex justify-between items-center">
                    <button type="button" onClick={logout} className="text-sm text-gray-600 hover:text-gray-900 underline">
                        Se déconnecter
                    </button>
                    <button
                        type="button"
                        onClick={accepter}
                        disabled={!coche || envoi}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                    >
                        {envoi ? 'Enregistrement…' : 'Accepter et continuer'}
                    </button>
                </div>
            </div>
        </div>
    );
};
