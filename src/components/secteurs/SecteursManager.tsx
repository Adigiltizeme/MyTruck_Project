import React, { useState } from 'react';
import { toast } from 'react-toastify';
import { PlusIcon, TrashIcon, XMarkIcon } from '@heroicons/react/24/outline';
import { useSecteurs } from '../../hooks/useSecteurs';
import { Secteur, secteursService } from '../../services/secteurs.service';

interface SecteursManagerProps {
    magasinId: string;
    /** Vendeurs déjà connus du magasin, proposés lors du rattachement à un secteur */
    vendeursConnus?: string[];
}

const message = (e: unknown) => (e instanceof Error ? e.message : 'Une erreur est survenue');

/**
 * Secteurs d'un magasin (ex. Animalerie, Jardinerie) et vendeurs rattachés.
 * Utilisé dans le profil du magasin et dans la gestion des magasins (admin).
 */
const SecteursManager: React.FC<SecteursManagerProps> = ({ magasinId, vendeursConnus = [] }) => {
    const { secteurs, loading, error, reload } = useSecteurs(magasinId);
    const [nouveau, setNouveau] = useState('');
    const [busy, setBusy] = useState(false);
    const [vendeurSaisi, setVendeurSaisi] = useState<Record<string, string>>({});
    const listeId = `vendeurs-connus-${magasinId}`;

    const executer = async (action: () => Promise<unknown>, succes?: string) => {
        setBusy(true);
        try {
            await action();
            if (succes) toast.success(succes);
            await reload();
        } catch (e) {
            toast.error(message(e));
        } finally {
            setBusy(false);
        }
    };

    const ajouter = () => {
        const nom = nouveau.trim();
        if (!nom) return;
        executer(async () => {
            await secteursService.create(magasinId, nom);
            setNouveau('');
        }, `Secteur « ${nom} » ajouté`);
    };

    const renommer = (s: Secteur, nom: string) => {
        const n = nom.trim();
        if (!n || n === s.nom) return;
        executer(() => secteursService.update(magasinId, s.id, { nom: n }), 'Secteur renommé');
    };

    const ajouterVendeur = (s: Secteur) => {
        const v = (vendeurSaisi[s.id] || '').trim();
        if (!v) return;
        if (s.vendeurs.some((n) => n.toLowerCase() === v.toLowerCase())) {
            setVendeurSaisi((p) => ({ ...p, [s.id]: '' }));
            return;
        }
        executer(async () => {
            await secteursService.update(magasinId, s.id, { vendeurs: [...s.vendeurs, v] });
            setVendeurSaisi((p) => ({ ...p, [s.id]: '' }));
        });
    };

    const retirerVendeur = (s: Secteur, v: string) =>
        executer(() => secteursService.update(magasinId, s.id, { vendeurs: s.vendeurs.filter((n) => n !== v) }));

    const supprimer = (s: Secteur) => {
        const nb = s._count?.commandes ?? 0;
        const texte = nb > 0
            ? `Le secteur « ${s.nom} » est utilisé par ${nb} commande(s) : il sera désactivé (plus proposé) mais conservé dans l'historique. Continuer ?`
            : `Supprimer le secteur « ${s.nom} » ?`;
        if (!window.confirm(texte)) return;
        executer(async () => {
            const r = await secteursService.remove(magasinId, s.id);
            toast.success(r.supprime ? 'Secteur supprimé' : 'Secteur désactivé');
        });
    };

    return (
        <div className="space-y-4">
            <p className="text-sm text-gray-600">
                Créez les secteurs de votre magasin (ex. Animalerie, Jardinerie) et rattachez-y vos vendeurs.
                À la création d'une commande, le secteur se remplit selon le vendeur, et la liste des livraisons
                peut être filtrée par secteur. Sans secteur, rien ne change.
            </p>

            {vendeursConnus.length > 0 && (
                <datalist id={listeId}>
                    {vendeursConnus.map((v) => <option key={v} value={v} />)}
                </datalist>
            )}

            <div className="flex gap-2">
                <input
                    type="text"
                    value={nouveau}
                    maxLength={40}
                    onChange={(e) => setNouveau(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ajouter(); } }}
                    placeholder="Nouveau secteur (ex. Animalerie)"
                    className="flex-1 border border-gray-300 rounded-md px-3 py-2 text-sm"
                    disabled={busy}
                />
                <button
                    type="button"
                    onClick={ajouter}
                    disabled={busy || !nouveau.trim()}
                    className="inline-flex items-center px-3 py-2 rounded-md bg-red-600 text-white text-sm font-medium hover:bg-red-700 disabled:opacity-50"
                >
                    <PlusIcon className="h-4 w-4 mr-1" /> Ajouter
                </button>
            </div>

            {loading && secteurs.length === 0 && <p className="text-sm text-gray-500">Chargement…</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}
            {!loading && !error && secteurs.length === 0 && (
                <p className="text-sm text-gray-500 italic">Aucun secteur pour ce magasin.</p>
            )}

            <ul className="space-y-3">
                {secteurs.map((s) => (
                    <li key={s.id} className={`border rounded-lg p-3 ${s.actif ? 'bg-white' : 'bg-gray-50 opacity-75'}`}>
                        <div className="flex flex-wrap items-center gap-2">
                            <input
                                key={`${s.id}-${s.nom}`}
                                type="text"
                                defaultValue={s.nom}
                                maxLength={40}
                                onBlur={(e) => renommer(s, e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); (e.target as HTMLInputElement).blur(); } }}
                                className="font-medium border border-transparent hover:border-gray-300 focus:border-gray-400 rounded px-2 py-1 text-sm"
                                aria-label={`Nom du secteur ${s.nom}`}
                                disabled={busy}
                            />
                            <span className="text-xs text-gray-500">{s._count?.commandes ?? 0} commande(s)</span>
                            <label className="ml-auto inline-flex items-center gap-1 text-sm text-gray-700">
                                <input
                                    type="checkbox"
                                    checked={s.actif}
                                    disabled={busy}
                                    onChange={(e) => executer(() => secteursService.update(magasinId, s.id, { actif: e.target.checked }))}
                                />
                                Actif
                            </label>
                            <button
                                type="button"
                                onClick={() => supprimer(s)}
                                disabled={busy}
                                className="p-1 text-gray-400 hover:text-red-600"
                                title="Supprimer le secteur"
                            >
                                <TrashIcon className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="text-xs text-gray-500">Vendeurs :</span>
                            {s.vendeurs.length === 0 && <span className="text-xs text-gray-400 italic">aucun</span>}
                            {s.vendeurs.map((v) => (
                                <span key={v} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-700">
                                    {v}
                                    <button
                                        type="button"
                                        onClick={() => retirerVendeur(s, v)}
                                        disabled={busy}
                                        className="ml-1 text-gray-400 hover:text-red-600"
                                        aria-label={`Retirer ${v}`}
                                    >
                                        <XMarkIcon className="h-3 w-3" />
                                    </button>
                                </span>
                            ))}
                            <input
                                type="text"
                                list={vendeursConnus.length > 0 ? listeId : undefined}
                                value={vendeurSaisi[s.id] || ''}
                                onChange={(e) => setVendeurSaisi((p) => ({ ...p, [s.id]: e.target.value }))}
                                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ajouterVendeur(s); } }}
                                placeholder="Ajouter un vendeur"
                                className="border border-gray-300 rounded px-2 py-0.5 text-xs w-40"
                                disabled={busy}
                            />
                            <button
                                type="button"
                                onClick={() => ajouterVendeur(s)}
                                disabled={busy || !(vendeurSaisi[s.id] || '').trim()}
                                className="text-xs text-red-600 hover:underline disabled:opacity-50"
                            >
                                Ajouter
                            </button>
                        </div>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default SecteursManager;
