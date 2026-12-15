import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { Star } from 'lucide-react';
import { avisService, AvisPublic } from '../services/avis.service';

const LIBELLES_NOTE = ['Cliquez sur les étoiles', 'Très insatisfait', 'Insatisfait', 'Neutre', 'Satisfait', 'Très satisfait'];

const Etoiles: React.FC<{ note: number; taille?: string }> = ({ note, taille = 'w-8 h-8' }) => (
    <div className="flex justify-center" aria-label={`${note} sur 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
            <Star key={star} className={`${taille} mx-1 ${star <= note ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} />
        ))}
    </div>
);

/** Bouton Google affiché à tous les clients, quelle que soit leur note (règles Google sur les avis). */
const BoutonGoogle: React.FC<{ url: string | null }> = ({ url }) => {
    if (!url) return null;
    return (
        <div className="mt-6">
            <p className="text-gray-600 mb-3">Vous pouvez aussi partager votre expérience sur Google :</p>
            <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block py-3 px-6 rounded-lg font-medium text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
                Publier mon avis sur Google
            </a>
        </div>
    );
};

const Carte: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-2xl w-full text-center">{children}</div>
    </div>
);

const AvisClient: React.FC = () => {
    const { token = '' } = useParams<{ token: string }>();
    const [infos, setInfos] = useState<AvisPublic | null>(null);
    const [chargement, setChargement] = useState(true);
    const [introuvable, setIntrouvable] = useState(false);
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [commentaire, setCommentaire] = useState('');
    const [loading, setLoading] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState('');
    const [refusEnvoye, setRefusEnvoye] = useState(false);

    useEffect(() => {
        let actif = true;
        avisService.getPublic(token)
            .then(data => { if (actif) setInfos(data); })
            .catch(() => { if (actif) setIntrouvable(true); })
            .finally(() => { if (actif) setChargement(false); });
        return () => { actif = false; };
    }, [token]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (rating === 0) {
            setError('Veuillez sélectionner une note');
            return;
        }
        setLoading(true);
        setError('');
        try {
            const res = await avisService.envoyerAvis(token, rating, commentaire.trim() || undefined);
            setInfos(prev => prev && { ...prev, googleAvisUrl: res.googleAvisUrl });
            setSubmitted(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Une erreur est survenue');
        } finally {
            setLoading(false);
        }
    };

    const refuserSms = async () => {
        try {
            await avisService.refuserSms(token);
            setRefusEnvoye(true);
        } catch {
            setError('Impossible d’enregistrer votre refus, merci de réessayer');
        }
    };

    const lienRefus = (
        <p className="text-center text-xs text-gray-500 mt-6">
            {refusEnvoye ? (
                'C’est noté : vous ne recevrez plus de SMS de demande d’avis.'
            ) : (
                <button type="button" onClick={refuserSms} className="underline hover:text-gray-700">
                    Ne plus recevoir de SMS de demande d’avis
                </button>
            )}
        </p>
    );

    if (chargement) {
        return <Carte><p className="text-gray-600">Chargement…</p></Carte>;
    }

    if (introuvable || !infos) {
        return (
            <Carte>
                <h1 className="text-2xl font-bold text-gray-800 mb-2">Lien invalide ou expiré</h1>
                <p className="text-gray-600">Ce lien de demande d’avis n’est plus valable.</p>
            </Carte>
        );
    }

    if (infos.avis || submitted) {
        const note = infos.avis?.rating ?? rating;
        const texte = infos.avis ? infos.avis.commentaire : commentaire.trim();
        return (
            <Carte>
                <h1 className="text-3xl font-bold text-gray-800 mb-2">Merci pour votre avis !</h1>
                <p className="text-gray-600 mb-6">
                    {infos.avis ? 'Vous avez déjà donné votre avis pour cette livraison.' : 'Votre retour nous aide à améliorer nos services.'}
                </p>
                <div className="bg-gray-50 rounded-lg p-6">
                    <Etoiles note={note} />
                    {texte && <p className="text-gray-700 italic mt-3">« {texte} »</p>}
                </div>
                <BoutonGoogle url={infos.googleAvisUrl} />
                {lienRefus}
            </Carte>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-xl p-8 max-w-2xl w-full">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-gray-800 mb-2">Comment s'est passée votre livraison ?</h1>
                    <p className="text-gray-600">
                        {infos.magasinNom ? `Livraison ${infos.magasinNom} par My Truck` : 'Livraison My Truck'}
                        {' — commande '}{infos.numeroCommande}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-3 text-center">Notez votre expérience</label>
                        <div className="flex justify-center">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    aria-label={`${star} étoile${star > 1 ? 's' : ''}`}
                                    onClick={() => setRating(star)}
                                    onMouseEnter={() => setHoverRating(star)}
                                    onMouseLeave={() => setHoverRating(0)}
                                    className="p-1 transition-transform hover:scale-110"
                                >
                                    <Star
                                        className={`w-12 h-12 ${star <= (hoverRating || rating) ? 'text-yellow-400 fill-current' : 'text-gray-300'} transition-colors`}
                                    />
                                </button>
                            ))}
                        </div>
                        <p className="text-center text-sm text-gray-500 mt-2">{LIBELLES_NOTE[rating]}</p>
                    </div>

                    <div>
                        <label htmlFor="commentaire" className="block text-sm font-medium text-gray-700 mb-2">Commentaire (facultatif)</label>
                        <textarea
                            id="commentaire"
                            rows={4}
                            className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                            placeholder="Partagez votre expérience avec nous..."
                            value={commentaire}
                            onChange={(e) => setCommentaire(e.target.value)}
                            maxLength={500}
                        />
                        <p className="text-sm text-gray-500 mt-1">{commentaire.length}/500 caractères</p>
                    </div>

                    {error && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <p className="text-red-800 text-sm">{error}</p>
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={loading || rating === 0}
                        className={`w-full py-3 px-6 rounded-lg font-medium text-white transition-colors ${loading || rating === 0 ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700'}`}
                    >
                        {loading ? 'Envoi en cours...' : 'Envoyer mon avis'}
                    </button>
                </form>

                <p className="text-center text-xs text-gray-500 mt-6">
                    Votre avis est conservé 3 ans et sert uniquement à améliorer nos livraisons.{' '}
                    <a href="/legal/confidentialite" className="underline">Confidentialité</a>
                </p>
                {lienRefus}
            </div>
        </div>
    );
};

export default AvisClient;
