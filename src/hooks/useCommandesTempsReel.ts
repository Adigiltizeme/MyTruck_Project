import { useEffect, useRef } from 'react';
import { simpleBackendService } from '../services/simple-backend.service';
import { CommandeMetier } from '../types/business.types';

/**
 * Événements temps réel des commandes (diffusés par App.tsx sur window).
 * Les événements reçus sont regroupés sur 300 ms : l'écran ne recharge que les commandes
 * concernées, ou tout si un événement n'a pas d'identifiant ou si la rafale est importante.
 */
export interface LotCommandes {
    /** Commandes créées ou modifiées, à recharger une par une */
    ids: string[];
    /** Commandes supprimées, à retirer */
    supprimes: string[];
    /** Recharger la liste entière */
    complet: boolean;
}

const EVENEMENTS = ['commande-updated', 'commande-status-changed', 'commande-chauffeurs-assigned'];
const DELAI_MS = 300;
const MAX_IDS = 10;

export const useCommandesTempsReel = (surLot: (lot: LotCommandes) => void) => {
    const surLotRef = useRef(surLot);
    surLotRef.current = surLot;

    useEffect(() => {
        const ids = new Set<string>();
        const supprimes = new Set<string>();
        let complet = false;
        let minuterie: ReturnType<typeof setTimeout> | null = null;

        const surEvenement = (event: Event) => {
            const detail = (event as CustomEvent).detail;
            const id: string | undefined = detail?.entityId || detail?.commandeId;
            if (!id) complet = true;
            else if (detail?.action === 'deleted') { supprimes.add(id); ids.delete(id); }
            else ids.add(id);

            if (minuterie) clearTimeout(minuterie);
            minuterie = setTimeout(() => {
                const lot: LotCommandes = {
                    ids: [...ids].filter(i => !supprimes.has(i)),
                    supprimes: [...supprimes],
                    complet: complet || ids.size > MAX_IDS,
                };
                ids.clear(); supprimes.clear(); complet = false; minuterie = null;
                surLotRef.current(lot);
            }, DELAI_MS);
        };

        EVENEMENTS.forEach(e => window.addEventListener(e, surEvenement));
        return () => {
            EVENEMENTS.forEach(e => window.removeEventListener(e, surEvenement));
            if (minuterie) clearTimeout(minuterie);
        };
    }, []);
};

/**
 * Recharge les commandes d'un lot et renvoie une fonction qui les applique à une liste.
 * `recuperer` doit renvoyer le même format que la liste (par défaut simpleBackendService).
 * Une commande illisible (supprimée ou hors de portée) est retirée ; `garder` permet
 * d'exclure une commande qui ne relève plus de l'écran (ex. cession / livraison).
 */
export const chargerLotCommandes = async (
    lot: LotCommandes,
    garder: (c: CommandeMetier) => boolean = () => true,
    recuperer: (id: string) => Promise<CommandeMetier | null> = id => simpleBackendService.getCommande(id)
): Promise<(liste: CommandeMetier[]) => CommandeMetier[]> => {
    const fraiches = await Promise.all(lot.ids.map(async id => {
        try { return { id, commande: await recuperer(id) }; }
        catch { return { id, commande: null as CommandeMetier | null }; }
    }));

    return (liste: CommandeMetier[]) => {
        let resultat = lot.supprimes.length
            ? liste.filter(c => !lot.supprimes.includes(c.id))
            : liste;
        for (const { id, commande } of fraiches) {
            const existe = resultat.some(c => c.id === id);
            if (!commande || !garder(commande)) {
                resultat = resultat.filter(c => c.id !== id);
            } else {
                resultat = existe
                    ? resultat.map(c => c.id === id ? commande : c)
                    : [commande, ...resultat];
            }
        }
        return resultat;
    };
};
