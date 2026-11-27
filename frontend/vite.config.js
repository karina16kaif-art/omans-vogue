import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { brandEndpoint, loadOriginBrand, startBrandBootstrap } from './src/lib/brand-bootstrap.js'
import { cloudinaryCandidates, heroWidths } from './src/lib/store-images.js'

const earlyBrand = {
  name: 'storefront-brand-bootstrap',
  apply: 'build',
  transformIndexHtml: {
    order: 'pre',
    handler() {
      const args = [JSON.stringify(brandEndpoint), loadOriginBrand, cloudinaryCandidates, JSON.stringify(heroWidths)];
      return [{ tag: 'script', injectTo: 'head', children: `(${startBrandBootstrap})(${args.join(',')});` }];
    }
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [earlyBrand, react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5001',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:5001',
        changeOrigin: true,
        secure: false,
      }
    }
  }
})
