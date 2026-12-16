import React, { useMemo } from 'react';
import { CommandeMetier } from '../../types/business.types';
import { secteurVuPar } from '../../services/secteurs.service';

interface Ligne {
    nom: string;
    commandes: number;
    livrees: number;
    montantHT: number;
}

const euros = (n: number) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

/**
 * Chiffres par secteur sur la période affichée : nombre de commandes, livrées, montant HT.
 * Masqué si aucune commande de la période n'a de secteur.
 */
export const SecteurBreakdown: React.FC<{ commandes: CommandeMetier[]; magasinId?: string | null }> = ({ commandes, magasinId }) => {
    const lignes = useMemo(() => {
        if (!commandes.some((c) => secteurVuPar(c, magasinId))) return [];
        const parSecteur = new Map<string, Ligne>();
        for (const c of commandes) {
            const nom = secteurVuPar(c, magasinId)?.nom || 'Sans secteur';
            const l = parSecteur.get(nom) ?? { nom, commandes: 0, livrees: 0, montantHT: 0 };
            l.commandes += 1;
            if (c.statuts?.livraison === 'LIVREE') l.livrees += 1;
            l.montantHT += Number(c.financier?.tarifHT || 0);
            parSecteur.set(nom, l);
        }
        // Secteurs par montant décroissant, « Sans secteur » en dernier
        return Array.from(parSecteur.values()).sort((a, b) =>
            a.nom === 'Sans secteur' ? 1 : b.nom === 'Sans secteur' ? -1 : b.montantHT - a.montantHT || a.nom.localeCompare(b.nom, 'fr'));
    }, [commandes, magasinId]);

    if (lignes.length === 0) return null;
    const total = lignes.reduce((t, l) => ({ commandes: t.commandes + l.commandes, livrees: t.livrees + l.livrees, montantHT: t.montantHT + l.montantHT }), { commandes: 0, livrees: 0, montantHT: 0 });

    return (
        <div className="bg-white rounded-xl p-6">
            <h3 className="text-lg font-semibold mb-4">Par secteur</h3>
            <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                    <thead>
                        <tr className="text-left text-gray-500 border-b">
                            <th className="py-2 pr-4 font-medium">Secteur</th>
                            <th className="py-2 pr-4 font-medium text-right">Commandes</th>
                            <th className="py-2 pr-4 font-medium text-right">Livrées</th>
                            <th className="py-2 font-medium text-right">Montant HT</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lignes.map((l) => (
                            <tr key={l.nom} className="border-b last:border-0">
                                <td className={`py-2 pr-4 ${l.nom === 'Sans secteur' ? 'text-gray-500 italic' : 'font-medium'}`}>{l.nom}</td>
                                <td className="py-2 pr-4 text-right">{l.commandes}</td>
                                <td className="py-2 pr-4 text-right">{l.livrees}</td>
                                <td className="py-2 text-right">{euros(l.montantHT)}</td>
                            </tr>
                        ))}
                    </tbody>
                    {lignes.length > 1 && (
                        <tfoot>
                            <tr className="border-t font-semibold">
                                <td className="py-2 pr-4">Total</td>
                                <td className="py-2 pr-4 text-right">{total.commandes}</td>
                                <td className="py-2 pr-4 text-right">{total.livrees}</td>
                                <td className="py-2 text-right">{euros(total.montantHT)}</td>
                            </tr>
                        </tfoot>
                    )}
                </table>
            </div>
        </div>
    );
};
