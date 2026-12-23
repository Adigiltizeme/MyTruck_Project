import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { apiService } from '../services/api.service';
import { isAdminRole } from '../utils/role-helpers';
import { useLocation } from 'react-router-dom';

interface UnreadCounts {
  messages: number;
  contacts: number;
  loading: boolean;
}

type Compteurs = { messages: number; contacts: number };
type Conversation = { _count?: { messages?: number } };
type Contact = { statut?: string };

// ─── Chargement partagé ───────────────────────────────────────────────────────
// Plusieurs composants utilisent ce hook en même temps (barre latérale, navigation, notifications) :
// un seul appel réseau est fait pour tous, et un résultat de moins de 5 s est réutilisé.
const FRAICHEUR_MS = 5000;
let enCours: Promise<Compteurs> | null = null;
let dernier: { cle: string; valeur: Compteurs; a: number } | null = null;
// Vérification de session partagée (une seule requête /auth/me par jeton)
let sessionVerifiee: { jeton: string; promesse: Promise<boolean> } | null = null;

const verifierSession = (jeton: string): Promise<boolean> => {
  if (sessionVerifiee?.jeton !== jeton) {
    sessionVerifiee = {
      jeton,
      promesse: apiService.get('/auth/me').then(r => !!r).catch(() => false),
    };
  }
  return sessionVerifiee.promesse;
};

const chargerCompteurs = (cle: string, admin: boolean, forcer: boolean): Promise<Compteurs> => {
  if (!forcer && dernier?.cle === cle && Date.now() - dernier.a < FRAICHEUR_MS) {
    return Promise.resolve(dernier.valeur);
  }
  if (enCours) return enCours;

  enCours = (async () => {
    let messages = 0;
    try {
      const conversations = await apiService.get('/messaging/conversations');
      const liste: Conversation[] = Array.isArray(conversations)
        ? conversations
        : (conversations as { data?: Conversation[] })?.data || [];
      messages = liste.reduce((total, conv) => total + (conv._count?.messages || 0), 0);
    } catch (error) {
      console.warn('📨 Erreur chargement messages non lus:', error);
    }

    // Contacts non lus : admins seulement (les magasins n'ont pas accès à /contacts)
    let contacts = 0;
    if (admin) {
      try {
        const reponse = await apiService.get('/contacts') as { data?: Contact[] };
        contacts = (reponse?.data || []).filter(contact => contact.statut === 'NOUVEAU').length;
      } catch (error) {
        console.warn('📋 Erreur chargement contacts non lus (admin):', error);
      }
    }

    const valeur = { messages, contacts };
    dernier = { cle, valeur, a: Date.now() };
    return valeur;
  })().finally(() => {
    enCours = null;
  });
  return enCours;
};

/**
 * Compteurs de messages et de contacts non lus, selon le rôle de l'utilisateur
 */
export const useUnreadCounts = () => {
  const { user } = useAuth();
  const location = useLocation();
  const [isReady, setIsReady] = useState(false);
  const [counts, setCounts] = useState<UnreadCounts>({ messages: 0, contacts: 0, loading: true });

  const fetchUnreadCounts = useCallback(async (forcer = false) => {
    const token = localStorage.getItem('authToken') || user?.token;
    if (!user || !token) {
      setCounts({ messages: 0, contacts: 0, loading: false });
      return;
    }
    try {
      const valeur = await chargerCompteurs(`${user.id}:${user.role}`, isAdminRole(user.role), forcer);
      setCounts({ ...valeur, loading: false });
    } catch (error) {
      console.error('❌ Erreur chargement compteurs non lus:', error);
      setCounts({ messages: 0, contacts: 0, loading: false });
    }
  }, [user]);

  // Attendre que la session soit valide avant d'interroger l'API
  useEffect(() => {
    if (!user?.id || !user?.token) {
      setIsReady(false);
      setCounts({ messages: 0, contacts: 0, loading: false });
      return;
    }
    let actif = true;
    const timer = setTimeout(async () => {
      const ok = await verifierSession(user.token as string);
      if (!actif) return;
      setIsReady(ok);
      if (!ok) setCounts({ messages: 0, contacts: 0, loading: false });
    }, 2000);
    return () => {
      actif = false;
      clearTimeout(timer);
    };
  }, [user?.id, user?.role, user?.token]);

  // Actualisation toutes les 30 secondes
  useEffect(() => {
    if (!isReady) return;
    const interval = setInterval(() => {
      if (user?.id && localStorage.getItem('authToken')) fetchUnreadCounts();
    }, 30000);
    return () => clearInterval(interval);
  }, [isReady, user?.id, fetchUnreadCounts]);

  // Chargement initial et à chaque changement de page (badges à jour après lecture)
  useEffect(() => {
    if (!isReady || !user?.id) return;
    const timer = setTimeout(() => fetchUnreadCounts(), 500);
    return () => clearTimeout(timer);
  }, [location.pathname, isReady, user?.id, fetchUnreadCounts]);

  // Rechargement forcé (appelé après lecture de messages ou traitement d'un contact)
  const refreshCounts = useCallback(() => {
    if (isReady && user?.id && localStorage.getItem('authToken')) fetchUnreadCounts(true);
  }, [isReady, user?.id, fetchUnreadCounts]);

  return {
    ...counts,
    refreshCounts
  };
};
