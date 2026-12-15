import React, { useEffect, useState } from 'react';
import { legalService } from '../services/legal.service';
import { LEGAL_ENTITY } from '../pages/legal/legal-content';

/** Profil d'un compte magasin : autoriser ou refuser le SMS de demande d'avis envoyé par My Truck à ses clients (CGU, section 11). */
export const SmsAvisMagasinSetting: React.FC = () => {
    const [actif, setActif] = useState<boolean | null>(null);
    const [saving, setSaving] = useState(false);
    const [erreur, setErreur] = useState<string | null>(null);

    useEffect(() => {
        legalService.statutCgu()
            .then(s => setActif(s.smsAvisActif))
            .catch(() => setErreur('Réglage indisponible pour le moment'));
    }, []);

    const changer = async (valeur: boolean) => {
        setSaving(true);
        setErreur(null);
        try {
            const res = await legalService.setSmsAvis(valeur);
            setActif(res.smsAvisActif);
        } catch {
            setErreur('Modification impossible, réessayez.');
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow mb-6">
            <h2 className="text-lg font-medium mb-2">Avis de vos clients</h2>
            <p className="text-sm text-gray-600 mb-3">
                Après chaque livraison, My Truck peut envoyer à votre client un seul SMS lui demandant son avis sur la livraison
                (<a href={`${LEGAL_ENTITY.siteWeb}/legal/cgu`} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">CGU, section 11</a>).
            </p>
            {actif !== null && (
                <label className="flex items-center gap-2 text-sm text-gray-800">
                    <input type="checkbox" checked={actif} disabled={saving} onChange={e => changer(e.target.checked)} />
                    Autoriser le SMS de demande d'avis à mes clients
                </label>
            )}
            {erreur && <p className="text-sm text-red-700 mt-2">{erreur}</p>}
        </div>
    );
};
