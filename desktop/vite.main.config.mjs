import { defineConfig } from 'vite';

// Adresse du site ouverte par l'application ; MYTRUCK_SITE_URL permet de viser un autre déploiement
const SITE_URL = process.env.MYTRUCK_SITE_URL || 'https://mytruck-transport.vercel.app';
// Compte Cloudinary de My Truck (nom public) : seules ses photos s'ouvrent dans l'application
const CLOUDINARY_CLOUD = process.env.MYTRUCK_CLOUDINARY_CLOUD || 'dpxqbfxqq';

// https://vitejs.dev/config
export default defineConfig({
  define: {
    __SITE_URL__: JSON.stringify(SITE_URL),
    __CLOUDINARY_CLOUD__: JSON.stringify(CLOUDINARY_CLOUD),
  },
});
