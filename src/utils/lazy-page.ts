import { lazy, ComponentType } from 'react';

const CLE = 'mytruck-rechargement-module';

/**
 * React.lazy avec reprise après un déploiement : si le fichier de la page n'existe plus
 * (nouvelle version en ligne alors que l'onglet ou l'app de bureau était resté ouvert),
 * la page est rechargée une seule fois pour récupérer la nouvelle version.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- contrainte de type de React.lazy
export const lazyPage = <T extends ComponentType<any>>(charger: () => Promise<{ default: T }>) =>
    lazy(async () => {
        try {
            const module = await charger();
            sessionStorage.removeItem(CLE);
            return module;
        } catch (erreur) {
            if (!sessionStorage.getItem(CLE)) {
                sessionStorage.setItem(CLE, '1');
                window.location.reload();
                // La page se recharge : on attend sans afficher d'erreur
                return new Promise<{ default: T }>(() => { });
            }
            throw erreur;
        }
    });
