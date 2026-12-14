import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const port = Number(process.env.DAYVIEW_API_PORT ?? 8080)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid DAYVIEW_API_PORT')

const proxy = { '/api/v1/': { target: `http://127.0.0.1:${port}` } }

// Backend WEEK 07 accepts cookie requests only from explicitly allowed origins.
const local = { host: '127.0.0.1', port: 5173, strictPort: true, proxy }

export default defineConfig({
  server: local,
  preview: local,
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
})
