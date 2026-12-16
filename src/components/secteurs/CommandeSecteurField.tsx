import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../../contexts/AuthContext';
import { useSecteurs } from '../../hooks/useSecteurs';
import { secteursService } from '../../services/secteurs.service';
import { CommandeMetier } from '../../types/business.types';
import { isAdminRole } from '../../utils/role-helpers';
import SecteurBadge from './SecteurBadge';

interface Props {
    commande: CommandeMetier;
    onUpdate: (c: CommandeMetier) => void;
}

/**
 * Secteur d'une commande dans son détail. Modifiable par l'admin et par le magasin concerné
 * (le demandeur pour une cession) ; lecture seule pour les autres.
 */
const CommandeSecteurField: React.FC<Props> = ({ commande, onUpdate }) => {
    const { user } = useAuth();
    const magasinConcerne = commande.type === 'INTER_MAGASIN' ? commande.magasinDestination?.id : commande.magasin?.id;
    const peutModifier = !!magasinConcerne && (isAdminRole(user?.role) || (user?.role === 'magasin' && user.storeId === magasinConcerne));
    const { secteurs } = useSecteurs(peutModifier ? magasinConcerne : null);
    const [enCours, setEnCours] = useState(false);

    const actuel = commande.secteur ?? null;
    // Secteurs proposés : les actifs, plus le secteur actuel même s'il a été désactivé
    const options = secteurs.filter((s) => s.actif || s.id === actuel?.id);

    if (!actuel && options.length === 0) return null;

    const changer = async (secteurId: string) => {
        setEnCours(true);
        try {
            const r = await secteursService.changerSecteurCommande(commande.id, secteurId || null);
            onUpdate({ ...commande, secteur: r.secteur });
            toast.success(r.secteur ? `Secteur : ${r.secteur.nom}` : 'Secteur retiré');
        } catch (e) {
            toast.error(e instanceof Error ? e.message : 'Impossible de changer le secteur');
        } finally {
            setEnCours(false);
        }
    };

    return (
        <p className="break-words flex items-center flex-wrap gap-2">
            <span className="text-gray-500 dark:text-gray-400 inline-block min-w-[100px]">Secteur:</span>
            {peutModifier && options.length > 0 ? (
                <select
                    value={actuel?.id || ''}
                    disabled={enCours}
                    onChange={(e) => changer(e.target.value)}
                    className="border border-gray-300 rounded-md px-2 py-1 text-sm bg-white"
                    aria-label="Secteur de la commande"
                >
                    <option value="">Aucun secteur</option>
                    {options.map((s) => (
                        <option key={s.id} value={s.id}>{s.nom}{s.actif ? '' : ' (désactivé)'}</option>
                    ))}
                </select>
            ) : (
                <SecteurBadge nom={actuel?.nom} />
            )}
        </p>
    );
};

export default CommandeSecteurField;
