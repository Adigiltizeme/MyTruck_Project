import { apiService } from './api.service';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

export interface ReglagesAvis {
    googleAvisUrl: string | null;
    envoiAuto: boolean;
    delaiMinutes: number;
}

export interface AvisAdmin {
    id: string;
    rating: number;
    commentaire: string | null;
    createdAt: string;
    commande: {
        id: string;
        numeroCommande: string;
        dateLivraison: string;
        magasin: { nom: string } | null;
        client: { nom: string; prenom: string | null; telephone: string | null } | null;
        chauffeurs: Array<{ chauffeur: { prenom: string | null; nom: string } }>;
    };
}

export interface StatsAvis {
    moyenne: number;
    totalAvis: number;
    demandesEnvoyees: number;
}

export interface AvisPublic {
    numeroCommande: string;
    dateLivraison: string;
    magasinNom: string | null;
    avis: { rating: number; commentaire: string | null } | null;
    googleAvisUrl: string | null;
}

export type ResultatDemandeAvis =
    | { envoye: true }
    | { envoye: false; raison: 'COMMANDE_INVALIDE' | 'DEJA_DEMANDE' | 'DEJA_NOTE' | 'SANS_TELEPHONE' | 'OPPOSITION' | 'MAGASIN_NON_AUTORISE' | 'ECHEC_SMS' };

export interface NoteChauffeur {
    chauffeurId: string;
    moyenne: number;
    total: number;
}

export interface MagasinAvis {
    id: string;
    nom: string;
    cguVersionAcceptee: string | null;
    cguAccepteeAt: string | null;
    smsAvisActif: boolean;
}

export const libellesRaisonDemande: Record<string, string> = {
    COMMANDE_INVALIDE: "La commande doit être une livraison client au statut « Livrée ».",
    DEJA_DEMANDE: 'Une demande d’avis a déjà été envoyée pour cette commande.',
    DEJA_NOTE: 'Le client a déjà donné son avis.',
    SANS_TELEPHONE: 'Aucun numéro de téléphone valide pour ce client.',
    OPPOSITION: 'Le client a refusé les SMS de demande d’avis.',
    MAGASIN_NON_AUTORISE: 'Le magasin n’a pas encore accepté les CGU ou a refusé les SMS de demande d’avis.',
    ECHEC_SMS: "L'envoi du SMS a échoué.",
};

/** Appels publics (page du client, sans compte) : pas de jeton de connexion. */
async function publicFetch<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${API_URL}/avis/public/${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as { message?: string }).message || 'Une erreur est survenue');
    return data as T;
}

class AvisService {
    // Page publique
    getPublic(token: string) {
        return publicFetch<AvisPublic>(encodeURIComponent(token));
    }

    envoyerAvis(token: string, rating: number, commentaire?: string) {
        return publicFetch<{ success: boolean; googleAvisUrl: string | null }>(encodeURIComponent(token), {
            method: 'POST',
            body: JSON.stringify({ rating, commentaire }),
        });
    }

    refuserSms(token: string) {
        return publicFetch<{ success: boolean }>(`${encodeURIComponent(token)}/opposition`, { method: 'POST' });
    }

    // Administration
    list(params: { skip?: number; take?: number; maxRating?: number } = {}) {
        return apiService.get<{ data: AvisAdmin[]; meta: { total: number; skip: number; take: number } }>('/avis', params);
    }

    parChauffeur() {
        return apiService.get<NoteChauffeur[]>('/avis/chauffeurs');
    }

    stats() {
        return apiService.get<StatsAvis>('/avis/stats');
    }

    getReglages() {
        return apiService.get<ReglagesAvis>('/avis/reglages');
    }

    updateReglages(dto: Partial<ReglagesAvis>) {
        return apiService.put<ReglagesAvis>('/avis/reglages', dto);
    }

    listMagasins() {
        return apiService.get<MagasinAvis[]>('/avis/magasins');
    }

    setSmsAvisMagasin(magasinId: string, actif: boolean) {
        return apiService.put<{ success: boolean; smsAvisActif: boolean }>(`/avis/magasins/${magasinId}`, { actif });
    }

    envoyerDemande(commandeId: string) {
        return apiService.post<ResultatDemandeAvis>(`/avis/demandes/${commandeId}`);
    }
}

export const avisService = new AvisService();
