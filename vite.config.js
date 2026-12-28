import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// AI so'rovlari server/ ga boradi (npm --prefix server start). Server yoqilmagan
// bo'lsa lab AI siz ishlayveradi: konsolda xato chiqmasligi uchun health ga
// "provayder yo'q" deb o'zimiz javob beramiz.
const apiProxy = {
  '/api/': {
    target: 'http://127.0.0.1:8080',
    configure: (proxy) => proxy.on('error', (_err, req, res) => {
      if (!res.writeHead || res.headersSent) return;
      const health = req.url === '/api/health';
      res.writeHead(health ? 200 : 502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(health ? { ok: false, providers: {} } : { error: { code: 'server', message: 'Server yoqilmagan' } }));
    }),
  },
}

// Lab bitta deploy ichida saytning /lab/ yo'lida joylashadi, shuning
// uchun production'da base = '/lab/'. Dev'da ildizda qolaveradi.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/lab/' : '/',
  plugins: [react()],
  // '@/' — src/olam ichidagi modellar (OlamLab yangi versiyasidan)
  resolve: { alias: { '@': fileURLToPath(new URL('./src/olam', import.meta.url)) } },
  server: {
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: apiProxy,
  },
  build: {
    // Bitta 1.2MB lik fayl o'rniga bir nechta bo'lakka bo'lamiz: brauzer
    // ularni parallel yuklaydi va kod o'zgarganda three.js qayta yuklanmaydi
    // (keshda qoladi) — demo paytida sahifa tezroq ochiladi.
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          r3f: ['@react-three/fiber', '@react-three/drei'],
          react: ['react', 'react-dom'],
        },
      },
    },
    chunkSizeWarningLimit: 900,
  },
}))
