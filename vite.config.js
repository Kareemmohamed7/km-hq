// إعدادات Vite: بنستخدم React، ومفيش أي base path خاص لأن الموقع على الجذر.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173 },
  build: { outDir: 'dist', sourcemap: false }
})
