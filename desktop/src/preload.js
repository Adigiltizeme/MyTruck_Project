// Pont minimal entre l'application de bureau et le site (aucun accès système exposé)
import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('mytruckDesktop', {
  isDesktop: true,
  platform: process.platform,
});
