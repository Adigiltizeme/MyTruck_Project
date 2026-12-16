import { apiService } from './api.service';

/** Secteur d'un magasin (ex. Animalerie, Jardinerie). */
export interface Secteur {
    id: string;
    nom: string;
    actif: boolean;
    vendeurs: string[];
    _count?: { commandes: number };
}

/** Forme courte renvoyée avec une commande. */
export interface SecteurCourt {
    id: string;
    nom: string;
}

class SecteursService {
    list(magasinId: string) {
        return apiService.get<Secteur[]>(`/magasins/${magasinId}/secteurs`);
    }

    create(magasinId: string, nom: string, vendeurs: string[] = []) {
        return apiService.post<Secteur>(`/magasins/${magasinId}/secteurs`, { nom, vendeurs });
    }

    update(magasinId: string, secteurId: string, data: Partial<Pick<Secteur, 'nom' | 'actif' | 'vendeurs'>>) {
        return apiService.patch<Secteur>(`/magasins/${magasinId}/secteurs/${secteurId}`, data);
    }

    remove(magasinId: string, secteurId: string) {
        return apiService.delete<{ supprime: boolean; desactive: boolean }>(`/magasins/${magasinId}/secteurs/${secteurId}`);
    }

    /** Change le secteur d'une commande existante (null pour le retirer). */
    changerSecteurCommande(commandeId: string, secteurId: string | null) {
        return apiService.patch<{ id: string; secteur: SecteurCourt | null }>(`/commandes/${commandeId}/secteur`, { secteurId });
    }

    /** Secteur d'un vendeur : le premier secteur actif qui le liste (comparaison sans casse ni espaces). */
    secteurDuVendeur(secteurs: Secteur[], vendeur: string | undefined | null): Secteur | undefined {
        const v = (vendeur || '').trim().toLowerCase();
        if (!v) return undefined;
        return secteurs.find((s) => s.actif && s.vendeurs.some((n) => n.trim().toLowerCase() === v));
    }
}

export const secteursService = new SecteursService();

/**
 * Secteur d'une commande vu depuis un magasin : le secteur appartient au magasin concerné
 * (le demandeur pour une cession). Le magasin cédant d'une cession n'y voit donc pas le secteur du demandeur.
 * Sans magasin (vue admin tous magasins), le secteur est toujours renvoyé.
 */
export function secteurVuPar(
    commande: { type?: string; secteur?: SecteurCourt | null; magasin?: { id?: string }; magasinDestination?: { id?: string } },
    magasinId?: string | null,
): SecteurCourt | null {
    if (!commande.secteur) return null;
    if (!magasinId) return commande.secteur;
    const concerne = commande.type === 'INTER_MAGASIN' ? commande.magasinDestination?.id : commande.magasin?.id;
    return concerne === magasinId ? commande.secteur : null;
}
