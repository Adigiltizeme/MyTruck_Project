import React, { useEffect, useRef } from 'react';
import { useSecteurs } from '../../hooks/useSecteurs';
import { secteursService } from '../../services/secteurs.service';

type ChangeEvt = { target: { name: string; value: unknown } };

interface SecteurSelectProps {
    /** Magasin concerné (le demandeur pour une cession) */
    magasinId?: string;
    value?: string | null;
    /** Vendeur saisi : préremplit le secteur auquel il est rattaché */
    vendeur?: string;
    error?: string;
    onChange: (e: ChangeEvt) => void;
}

/**
 * Choix du secteur à la création d'une commande ou d'une cession.
 * N'apparaît que si le magasin a des secteurs actifs ; le choix devient alors obligatoire
 * (signalé au formulaire par le champ secteurRequis).
 */
const SecteurSelect: React.FC<SecteurSelectProps> = ({ magasinId, value, vendeur, error, onChange }) => {
    const { secteursActifs, pret } = useSecteurs(magasinId);
    const requis = secteursActifs.length > 0;
    const dernierVendeur = useRef<string | undefined>(undefined);

    // Signaler au formulaire si le choix est obligatoire
    useEffect(() => {
        // Attendre la liste du magasin courant : sinon un secteur déjà choisi serait effacé pendant le chargement
        if (!pret) return;
        onChange({ target: { name: 'secteurRequis', value: requis } });
        // Secteur d'un autre magasin (magasin changé) : on le retire
        if (value && !secteursActifs.some((s) => s.id === value)) {
            onChange({ target: { name: 'secteurId', value: null } });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pret, requis, magasinId, secteursActifs.length]);

    // Préremplissage selon le vendeur (seulement quand le vendeur change)
    useEffect(() => {
        if (!pret || vendeur === dernierVendeur.current) return;
        const premierPassage = dernierVendeur.current === undefined;
        dernierVendeur.current = vendeur;
        // Au premier affichage, un secteur déjà choisi (retour sur l'étape) est conservé
        if (premierPassage && value) return;
        const s = secteursService.secteurDuVendeur(secteursActifs, vendeur);
        if (s && s.id !== value) onChange({ target: { name: 'secteurId', value: s.id } });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [vendeur, secteursActifs, pret]);

    if (!magasinId || !requis) return null;

    return (
        <div className="flex flex-col">
            <label htmlFor="secteurId" className="text-sm font-medium text-gray-700 mb-1">
                Secteur <span className="text-red-500">*</span>
            </label>
            <select
                id="secteurId"
                name="secteurId"
                value={value || ''}
                onChange={(e) => onChange({ target: { name: 'secteurId', value: e.target.value || null } })}
                className={`border rounded-md px-3 py-2 bg-white ${error ? 'border-red-500' : 'border-gray-300'}`}
            >
                <option value="">Choisir le secteur…</option>
                {secteursActifs.map((s) => (
                    <option key={s.id} value={s.id}>{s.nom}</option>
                ))}
            </select>
            {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
        </div>
    );
};

export default SecteurSelect;
