import { apiService } from './api.service';

export interface StatutCgu {
    versionEnVigueur: string;
    acceptationRequise: boolean;
    versionAcceptee: string | null;
    accepteeLe?: string | null;
    /** Réglage du magasin sur les SMS de demande d'avis (null pour les comptes non magasin) */
    smsAvisActif: boolean | null;
}

class LegalService {
    statutCgu() {
        return apiService.get<StatutCgu>('/legal/cgu/statut');
    }

    accepterCgu(version: string) {
        return apiService.post<{ success: boolean; version: string }>('/legal/cgu/accepter', { version });
    }

    setSmsAvis(actif: boolean) {
        return apiService.patch<{ success: boolean; smsAvisActif: boolean }>('/legal/sms-avis', { actif });
    }
}

export const legalService = new LegalService();
