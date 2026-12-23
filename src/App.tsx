import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/Login';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './pages/Home';
import DevModeToggle from './components/DevModeToggle';
import { useEffect, useState, useCallback, Suspense } from 'react';
import { lazyPage } from './utils/lazy-page';
import { OptimizedImageCache } from './services/optimized-image-cache.service';
import Dexie from 'dexie';
import { ToastContainer } from 'react-toastify';
import { AuthService } from './services/authService';
import { handleStorageError } from './utils/error-handler';
import { useNotifications } from './contexts/NotificationContext';
import { setNotificationContext } from './services/notificationService';
import 'react-toastify/dist/ReactToastify.css';
import { DbRepair } from './utils/db-repair';
import { useAuth } from './contexts/AuthContext';
import TestAuth from './components/TestAuth';
import { OfflineProvider, useOffline } from './contexts/OfflineContext';
import { OfflineIndicator } from './components/OfflineIndicator';
import { UpdateAnnouncement } from './components/UpdateAnnouncement';
import { CguAcceptanceGate } from './components/CguAcceptanceGate';
import { useCommandesRealtime } from './hooks/useCommandesRealtime';

// Pages chargées à la demande : seul le code de la page ouverte est téléchargé
const ChargementPage = () => (
  <div className="flex items-center justify-center min-h-[50vh]" role="status" aria-label="Chargement">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-red-600" />
  </div>
);

const Dashboard = lazyPage(() => import('./pages/Dashboard'));
const Deliveries = lazyPage(() => import('./pages/Deliveries/Deliveries'));
const Drivers = lazyPage(() => import('./pages/Drivers'));
const Profile = lazyPage(() => import('./pages/Profile/Profile'));
const CommandeDetailPage = lazyPage(() => import('./pages/Deliveries/CommandeDetailPage'));
const Signup = lazyPage(() => import('./pages/Signup'));
const SignupSuccess = lazyPage(() => import('./pages/SignupSuccess'));
const ForgotPassword = lazyPage(() => import('./pages/ForgotPassword'));
const ResetPassword = lazyPage(() => import('./pages/ResetPassword'));
const Settings = lazyPage(() => import('./pages/settings/settings'));
const Cessions = lazyPage(() => import('./pages/Deliveries/Cessions'));
const DocumentsPage = lazyPage(() => import('./pages/documents/documents'));
const SlotsManagement = lazyPage(() => import('./components/admin/SlotsManagement').then(m => ({ default: m.SlotsManagement })));
const ChauffeurManagement = lazyPage(() => import('./pages/admin/ChauffeurManagement'));
const MagasinManagement = lazyPage(() => import('./pages/admin/MagasinManagement'));
const AdminManagement = lazyPage(() => import('./pages/admin/AdminManagement'));
const ContactsManagement = lazyPage(() => import('./pages/admin/ContactsManagement'));
const AnnouncementManagement = lazyPage(() => import('./pages/admin/AnnouncementManagement'));
const OffresSpecialesManagement = lazyPage(() => import('./pages/admin/OffresSpecialesManagement'));
const AvisManagement = lazyPage(() => import('./pages/admin/AvisManagement'));
const OrganisationsManagement = lazyPage(() => import('./pages/admin/OrganisationsManagement'));
const ClientManagement = lazyPage(() => import('./pages/magasin/ClientManagement'));
const CreneauxDisponibles = lazyPage(() => import('./pages/magasin/CreneauxDisponibles'));
const MagasinContactMessages = lazyPage(() => import('./components/MagasinContactMessages'));
const RealTimeMessaging = lazyPage(() => import('./components/RealTimeMessaging'));
const LiveTracking = lazyPage(() => import('./pages/admin/LiveTracking').then(m => ({ default: m.LiveTracking })));
const AvisClient = lazyPage(() => import('./pages/AvisClient'));
const PublicTrackingPage = lazyPage(() => import('./pages/PublicTrackingPage'));
const LegalPage = lazyPage(() => import('./pages/legal/LegalPage'));

const App = () => {

  const { dataService, isOnline } = useOffline();

  const notificationContext = useNotifications();

  const { refreshUserContext } = useAuth();

  // ✅ État pour forcer le refresh global lors des mises à jour WebSocket
  const [globalRefreshTrigger, setGlobalRefreshTrigger] = useState(0);

  // ✅ WEBSOCKET GLOBAL - Connecté dès le chargement de l'app
  const handleCommandeUpdate = useCallback((data: unknown) => {
    console.log('📡 [App] Commande mise à jour globale:', data);
    setGlobalRefreshTrigger(prev => prev + 1);
    // Forcer le rechargement des données dans tous les composants qui écoutent
    window.dispatchEvent(new CustomEvent('commande-updated', { detail: data }));
  }, []);

  const handleStatusChange = useCallback((data: unknown) => {
    console.log('📡 [App] Changement statut global:', data);
    setGlobalRefreshTrigger(prev => prev + 1);
    window.dispatchEvent(new CustomEvent('commande-status-changed', { detail: data }));
  }, []);

  const handleChauffeurAssigned = useCallback((data: unknown) => {
    console.log('📡 [App] Chauffeur assigné global:', data);
    setGlobalRefreshTrigger(prev => prev + 1);
    window.dispatchEvent(new CustomEvent('commande-chauffeurs-assigned', { detail: data }));
  }, []);

  // Connexion WebSocket globale
  useCommandesRealtime({
    onCommandeUpdated: handleCommandeUpdate,
    onCommandeStatusChanged: handleStatusChange,
    onCommandeChauffeurAssigned: handleChauffeurAssigned,
    autoConnect: true
  });

  // Initialiser le service de notification
  useEffect(() => {
    setNotificationContext(notificationContext);
  }, [notificationContext]);

  // Initialise le service d'authentification
  useEffect(() => {
    const initAuth = async () => {
      try {
        // Session issue de l'API My Truck : rien à charger depuis la base locale
        const userSource = localStorage.getItem('userSource');
        const preferredSource = localStorage.getItem('preferredDataSource');

        if (userSource === 'backend' || preferredSource === 'backend_api') {
          return;
        }

        // Charger les utilisateurs depuis la BD locale
        await AuthService.loadUsersFromDB();
      } catch (error) {
        console.error('Erreur lors de l\'initialisation de l\'authentification:', error);
      }
    };

    initAuth();
  }, [isOnline]);

  useEffect(() => {
    // Au démarrage de l'application, réparer les relations utilisateur-magasin
    // si nécessaire
    const repairIfNeeded = async () => {
      try {
        // Vérifier s'il y a eu des problèmes récents
        const lastRepair = localStorage.getItem('lastUserStoreRepair');
        const now = Date.now();

        // Ne réparer qu'une fois par jour maximum
        if (!lastRepair || (now - parseInt(lastRepair)) > 24 * 60 * 60 * 1000) {
          const result = await DbRepair.repairUserStoreRelations();
          if (result.fixed > 0) {
            console.log(`Relations utilisateur-magasin réparées: ${result.fixed} corrections`);

            // Rafraîchir le contexte utilisateur si l'utilisateur actuel est affecté
            refreshUserContext();
          }

          // Enregistrer la date de la dernière réparation
          localStorage.setItem('lastUserStoreRepair', now.toString());
        }
      } catch (error) {
        console.error('Erreur lors de la tentative de réparation:', error);
      }
    };

    repairIfNeeded();
  }, []);

  // Fonction de nettoyage des brouillons
  const cleanupBrouillons = async () => {
    try {
      const db = new Dexie('MyTruckDrafts');
      db.version(1).stores({
        drafts: '++id,timestamp,status,storeId'
      });

      // Récupérer tous les brouillons
      const allDrafts = await db.table('drafts').toArray();

      // Pour chaque brouillon, s'assurer que storeId et magasin.id concordent
      for (const draft of allDrafts) {
        let shouldUpdate = false;

        // Si le brouillon n'a pas de storeId mais a un magasin.id interne
        if (!draft.storeId && draft.data?.magasin?.id) {
          draft.storeId = draft.data.magasin.id;
          shouldUpdate = true;
        }

        // Si le brouillon a un storeId mais pas de magasin.id interne cohérent
        if (draft.storeId &&
          (!draft.data?.magasin?.id || draft.data.magasin.id !== draft.storeId)) {

          if (!draft.data) draft.data = {};
          if (!draft.data.magasin) draft.data.magasin = {};

          draft.data.magasin.id = draft.storeId;
          shouldUpdate = true;
        }

        if (shouldUpdate) {
          await db.table('drafts').update(draft.id, draft);
          console.log(`Brouillon corrigé - ID: ${draft.id}, storeId: ${draft.storeId}`);
        }
      }

      console.log('Nettoyage des brouillons terminé');
    } catch (error) {
      if (!handleStorageError(error)) {
        console.error('Erreur lors du nettoyage des brouillons:', error);
      }
    }
  };

  // Exécuter au démarrage
  cleanupBrouillons();

  // Effet pour nettoyer le cache d'images et lancer la migration automatique
  useEffect(() => {
    const initImageSystem = async () => {
      try {
        // Nettoyer le cache d'images périodiquement
        await OptimizedImageCache.cleanupCache();

      } catch (error) {
        if (!handleStorageError(error)) {
          console.error('Erreur lors de l\'initialisation du système d\'images:', error);
        }
      }
    };

    initImageSystem();

    // Définir un nettoyage périodique (une fois par jour)
    const cleanupInterval = setInterval(() => {
      OptimizedImageCache.cleanupCache()
        .catch(err => console.error('Erreur lors du nettoyage du cache:', err));
    }, 24 * 60 * 60 * 1000);

    return () => {
      clearInterval(cleanupInterval);
    };
  }, [isOnline, dataService]);

  return (
    <OfflineProvider>
      <div className="min-h-screen bg-gray-50">
        {/* Annonces de mise à jour */}
        <UpdateAnnouncement />

        {/* Acceptation des CGU par les comptes magasin (bloquante) */}
        <CguAcceptanceGate />

        <Suspense fallback={<ChargementPage />}>
        <Routes>
          {/* Routes publiques (sans authentification) */}
          <Route path="/avis/:token" element={<AvisClient />} />
          <Route path="/suivi/:token" element={<PublicTrackingPage />} />
          <Route path="/legal/:doc" element={<LegalPage />} />

          <Route path="/" element={<Layout />}>
            <Route path="/login" element={<Login />} />
            {/* <Route path="/login" element={<TestAuth />} /> */}
            <Route path="/signup" element={<Signup />} />
            <Route path="/signup-success" element={<SignupSuccess />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route
              path="/home"
              element={
                <ProtectedRoute requiresAuth={false}>
                  <HomePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/deliveries"
              element={
                <ProtectedRoute>
                  <Deliveries type="CLIENT" />
                </ProtectedRoute>
              }
            />
            <Route
              path="/commande/:id"
              element={
                <ProtectedRoute>
                  <CommandeDetailPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/cessions"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction', 'magasin', 'chauffeur']}>
                  <Cessions />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chauffeurs"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <ChauffeurManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/magasins"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <MagasinManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admins"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <AdminManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/contacts"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <ContactsManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/announcements"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <AnnouncementManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/avis-clients"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <AvisManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/offres-speciales"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <OffresSpecialesManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/super-admin/organisations"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <OrganisationsManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/documents"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction', 'magasin']}>
                  <DocumentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/slots"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <SlotsManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/contact-mytruck"
              element={
                <ProtectedRoute allowedRoles={['magasin']}>
                  <MagasinContactMessages />
                </ProtectedRoute>
              }
            />
            <Route
              path="/messagerie"
              element={
                <ProtectedRoute allowedRoles={['magasin', 'admin', 'direction', 'chauffeur']}>
                  <RealTimeMessaging />
                </ProtectedRoute>
              }
            />
            <Route
              path="/tracking"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <LiveTracking />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction']}>
                  <Settings />
                </ProtectedRoute>
              }
            />
            <Route
              path="/clients"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction', 'magasin']}>
                  <ClientManagement />
                </ProtectedRoute>
              }
            />
            <Route
              path="/creneaux-disponibles"
              element={
                <ProtectedRoute allowedRoles={['admin', 'direction', 'magasin']}>
                  <CreneauxDisponibles />
                </ProtectedRoute>
              }
            />
            <Route
              path="/unauthorized"
              element={
                <div className="flex items-center justify-center h-screen">
                  <div className="text-center">
                    <h1 className="text-3xl font-bold text-red-600 mb-4">Accès non autorisé</h1>
                    <p className="mb-4">Vous n'avez pas les permissions nécessaires pour accéder à cette page.</p>
                    <button
                      onClick={() => window.history.back()}
                      className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                    >
                      Retour
                    </button>
                  </div>
                </div>
              }
            />
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Route>
        </Routes>
        </Suspense>
        {/* <OfflineIndicator /> */}
        {/* {import.meta.env.DEV && <DevModeToggle />} */}
        <ToastContainer
          position="bottom-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="light"
        />
      </div>
    </OfflineProvider>
  );
};

export default App;