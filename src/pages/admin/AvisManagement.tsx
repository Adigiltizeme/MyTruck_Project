import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { avisService, AvisAdmin, MagasinAvis, ReglagesAvis, StatsAvis } from '../../services/avis.service';

const messageErreur = (e: unknown, defaut: string) => (e instanceof Error && e.message) || defaut;
const jourAffiche = (d: string) => new Date(d).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris' });
const PAGE = 50;

const Etoiles: React.FC<{ note: number }> = ({ note }) => (
    <span className="inline-flex" aria-label={`${note} sur 5`}>
        {[1, 2, 3, 4, 5].map(s => (
            <Star key={s} className={`w-4 h-4 ${s <= note ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} />
        ))}
    </span>
);

/** Avis des clients après livraison : réglages des demandes par SMS, statistiques et liste. */
const AvisManagement: React.FC = () => {
    const [avis, setAvis] = useState<AvisAdmin[]>([]);
    const [total, setTotal] = useState(0);
    const [skip, setSkip] = useState(0);
    const [seulementNegatifs, setSeulementNegatifs] = useState(false);
    const [stats, setStats] = useState<StatsAvis | null>(null);
    const [reglages, setReglages] = useState<ReglagesAvis | null>(null);
    const [magasins, setMagasins] = useState<MagasinAvis[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [info, setInfo] = useState<string | null>(null);

    const chargerListe = async (debut: number, negatifs: boolean) => {
        const res = await avisService.list({ skip: debut, take: PAGE, ...(negatifs ? { maxRating: 2 } : {}) });
        setAvis(res.data);
        setTotal(res.meta.total);
        setSkip(debut);
    };

    const charger = async () => {
        setLoading(true);
        try {
            const [s, r, m] = await Promise.all([avisService.stats(), avisService.getReglages(), avisService.listMagasins()]);
            setStats(s);
            setReglages(r);
            setMagasins(m);
            await chargerListe(0, seulementNegatifs);
            setError(null);
        } catch (e) {
            setError(messageErreur(e, 'Impossible de charger les avis'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { charger(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const changerFiltre = async (negatifs: boolean) => {
        setSeulementNegatifs(negatifs);
        try {
            await chargerListe(0, negatifs);
        } catch (e) {
            setError(messageErreur(e, 'Impossible de charger les avis'));
        }
    };

    const changerPage = async (debut: number) => {
        try {
            await chargerListe(debut, seulementNegatifs);
        } catch (e) {
            setError(messageErreur(e, 'Impossible de charger les avis'));
        }
    };

    const enregistrer = async () => {
        if (!reglages) return;
        setSaving(true);
        setInfo(null);
        try {
            setReglages(await avisService.updateReglages({
                googleAvisUrl: reglages.googleAvisUrl?.trim() || null,
                envoiAuto: reglages.envoiAuto,
                delaiMinutes: Number(reglages.delaiMinutes),
            }));
            setError(null);
            setInfo('Réglages enregistrés');
        } catch (e) {
            setError(messageErreur(e, 'Enregistrement impossible'));
        } finally {
            setSaving(false);
        }
    };

    // Refus (ou accord) transmis par un magasin, par écrit ou par téléphone
    const basculerMagasin = async (m: MagasinAvis) => {
        try {
            const res = await avisService.setSmsAvisMagasin(m.id, !m.smsAvisActif);
            setMagasins(list => list.map(x => (x.id === m.id ? { ...x, smsAvisActif: res.smsAvisActif } : x)));
        } catch (e) {
            setError(messageErreur(e, 'Modification impossible'));
        }
    };

    const input = 'w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500';
    const tauxReponse = stats && stats.demandesEnvoyees > 0
        ? Math.round((stats.totalAvis / stats.demandesEnvoyees) * 100)
        : null;

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-6">Avis clients</h1>

            {error && <div className="mb-4 p-4 bg-red-100 border border-red-300 text-red-700 rounded-lg">{error}</div>}
            {info && <div className="mb-4 p-4 bg-green-100 border border-green-300 text-green-700 rounded-lg">{info}</div>}

            {loading ? (
                <p className="text-gray-600">Chargement…</p>
            ) : (
                <>
                    {stats && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                            <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-200">
                                <p className="text-sm text-gray-500">Note moyenne</p>
                                <p className="text-2xl font-semibold text-gray-900">{stats.totalAvis ? `${stats.moyenne.toFixed(1)} / 5` : '—'}</p>
                            </div>
                            <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-200">
                                <p className="text-sm text-gray-500">Avis reçus</p>
                                <p className="text-2xl font-semibold text-gray-900">{stats.totalAvis}</p>
                            </div>
                            <div className="p-4 bg-white rounded-lg shadow-sm border border-gray-200">
                                <p className="text-sm text-gray-500">Taux de réponse aux SMS</p>
                                <p className="text-2xl font-semibold text-gray-900">{tauxReponse === null ? '—' : `${tauxReponse} %`}</p>
                                <p className="text-xs text-gray-400">{stats.demandesEnvoyees} demande(s) envoyée(s)</p>
                            </div>
                        </div>
                    )}

                    {reglages && (
                        <div className="mb-8 p-6 bg-white rounded-lg shadow-md border border-gray-200">
                            <h2 className="text-xl font-semibold mb-4">Demande d’avis par SMS</h2>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <label className="md:col-span-2 flex items-center gap-2 text-sm text-gray-700">
                                    <input
                                        type="checkbox"
                                        checked={reglages.envoiAuto}
                                        onChange={e => setReglages({ ...reglages, envoiAuto: e.target.checked })}
                                    />
                                    Envoyer automatiquement un SMS après chaque livraison client (un seul SMS, entre 9 h et 20 h)
                                </label>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Délai après la livraison (minutes)</label>
                                    <input
                                        type="number" min={0} max={1440} className={input}
                                        value={reglages.delaiMinutes}
                                        onChange={e => setReglages({ ...reglages, delaiMinutes: Number(e.target.value) })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Lien « Publier sur Google » de votre fiche</label>
                                    <input
                                        className={input}
                                        placeholder="https://g.page/r/…/review"
                                        value={reglages.googleAvisUrl || ''}
                                        onChange={e => setReglages({ ...reglages, googleAvisUrl: e.target.value })}
                                    />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Fiche d’établissement Google → « Demander des avis » → copier le lien. Il est proposé à tous les clients après leur note, quelle que soit la note (règle Google).
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={enregistrer}
                                disabled={saving}
                                className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                            >
                                {saving ? 'Enregistrement…' : 'Enregistrer'}
                            </button>
                        </div>
                    )}

                    {magasins.length > 0 && (
                        <div className="mb-8 p-6 bg-white rounded-lg shadow-md border border-gray-200">
                            <h2 className="text-xl font-semibold mb-1">Magasins</h2>
                            <p className="text-sm text-gray-600 mb-4">
                                Un SMS n’est envoyé que pour les magasins qui ont accepté les CGU (section 11) et n’ont pas refusé ces SMS.
                            </p>
                            <div className="overflow-x-auto">
                                <table className="min-w-full text-sm">
                                    <thead className="text-left text-gray-600">
                                        <tr>
                                            <th className="py-2 pr-4">Magasin</th>
                                            <th className="py-2 pr-4">CGU acceptées</th>
                                            <th className="py-2">SMS de demande d’avis</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {magasins.map(m => (
                                            <tr key={m.id} className="border-t border-gray-100">
                                                <td className="py-2 pr-4">{m.nom}</td>
                                                <td className="py-2 pr-4">
                                                    {m.cguVersionAcceptee
                                                        ? `Version ${m.cguVersionAcceptee}${m.cguAccepteeAt ? ` le ${jourAffiche(m.cguAccepteeAt)}` : ''}`
                                                        : <span className="text-amber-700">En attente</span>}
                                                </td>
                                                <td className="py-2">
                                                    <label className="inline-flex items-center gap-2">
                                                        <input type="checkbox" checked={m.smsAvisActif} onChange={() => basculerMagasin(m)} />
                                                        {m.smsAvisActif ? 'Autorisés' : 'Refusés'}
                                                    </label>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    <div className="flex items-center justify-between mb-3">
                        <h2 className="text-xl font-semibold">Avis reçus</h2>
                        <label className="flex items-center gap-2 text-sm text-gray-700">
                            <input type="checkbox" checked={seulementNegatifs} onChange={e => changerFiltre(e.target.checked)} />
                            Seulement les notes de 1 ou 2 (clients à rappeler)
                        </label>
                    </div>

                    {avis.length === 0 ? (
                        <p className="text-gray-600">Aucun avis pour le moment.</p>
                    ) : (
                        <div className="overflow-x-auto bg-white rounded-lg shadow-sm border border-gray-200">
                            <table className="min-w-full text-sm">
                                <thead className="bg-gray-50 text-left text-gray-600">
                                    <tr>
                                        <th className="px-4 py-2">Date</th>
                                        <th className="px-4 py-2">Note</th>
                                        <th className="px-4 py-2">Commentaire</th>
                                        <th className="px-4 py-2">Commande</th>
                                        <th className="px-4 py-2">Client</th>
                                        <th className="px-4 py-2">Chauffeur(s)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {avis.map(a => (
                                        <tr key={a.id} className={`border-t border-gray-100 ${a.rating <= 2 ? 'bg-red-50' : ''}`}>
                                            <td className="px-4 py-2 whitespace-nowrap">{jourAffiche(a.createdAt)}</td>
                                            <td className="px-4 py-2"><Etoiles note={a.rating} /></td>
                                            <td className="px-4 py-2 max-w-md">{a.commentaire || <span className="text-gray-400">—</span>}</td>
                                            <td className="px-4 py-2 whitespace-nowrap">
                                                {a.commande.numeroCommande}
                                                <div className="text-xs text-gray-500">{a.commande.magasin?.nom}</div>
                                            </td>
                                            <td className="px-4 py-2 whitespace-nowrap">
                                                {[a.commande.client?.prenom, a.commande.client?.nom].filter(Boolean).join(' ') || '—'}
                                                {a.commande.client?.telephone && (
                                                    <div className="text-xs"><a className="text-blue-600" href={`tel:${a.commande.client.telephone}`}>{a.commande.client.telephone}</a></div>
                                                )}
                                            </td>
                                            <td className="px-4 py-2">
                                                {a.commande.chauffeurs.map(c => [c.chauffeur.prenom, c.chauffeur.nom].filter(Boolean).join(' ')).join(', ') || '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {total > PAGE && (
                        <div className="flex justify-between items-center mt-4 text-sm">
                            <button disabled={skip === 0} onClick={() => changerPage(Math.max(0, skip - PAGE))} className="px-3 py-1 border rounded disabled:opacity-40">Précédent</button>
                            <span className="text-gray-600">{skip + 1}–{Math.min(skip + PAGE, total)} sur {total}</span>
                            <button disabled={skip + PAGE >= total} onClick={() => changerPage(skip + PAGE)} className="px-3 py-1 border rounded disabled:opacity-40">Suivant</button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default AvisManagement;
