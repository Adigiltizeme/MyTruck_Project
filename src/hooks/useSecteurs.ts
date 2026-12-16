import { useCallback, useEffect, useState } from 'react';
import { Secteur, secteursService } from '../services/secteurs.service';

/** Secteurs d'un magasin, rechargeables. Sans magasin : liste vide. */
export function useSecteurs(magasinId: string | undefined | null) {
    const [secteurs, setSecteurs] = useState<Secteur[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    // Magasin dont la liste est chargée : tant qu'il diffère du magasin demandé, la liste n'est pas fiable
    const [chargePour, setChargePour] = useState<string | null>(null);

    const reload = useCallback(async () => {
        if (!magasinId) {
            setSecteurs([]);
            setChargePour(null);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            setSecteurs(await secteursService.list(magasinId));
        } catch (e) {
            setSecteurs([]);
            setError(e instanceof Error ? e.message : 'Impossible de charger les secteurs');
        } finally {
            setLoading(false);
            setChargePour(magasinId);
        }
    }, [magasinId]);

    useEffect(() => {
        reload();
    }, [reload]);

    const pret = !!magasinId && chargePour === magasinId && !loading;
    return { secteurs, secteursActifs: secteurs.filter((s) => s.actif), loading, pret, error, reload };
}
