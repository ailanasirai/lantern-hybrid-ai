import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const projectId = env.VITE_FIREBASE_PROJECT_ID
  // Google sign-in helper pages, served through this dev server so the browser
  // treats them as the same site (avoids blocked third-party storage).
  const authProxy = projectId
    ? {
        '/__/auth': { target: `https://${projectId}.firebaseapp.com`, changeOrigin: true, secure: true },
        '/__/firebase': { target: `https://${projectId}.firebaseapp.com`, changeOrigin: true, secure: true },
      }
    : undefined

  return {
    // basicSsl: local https, needed because Firebase opens the sign-in page with https
    plugins: [react(), tailwindcss(), basicSsl()],
    server: { port: 5173, strictPort: true, proxy: authProxy },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
            leaflet: ['leaflet', 'react-leaflet'],
          },
        },
      },
    },
  }
})