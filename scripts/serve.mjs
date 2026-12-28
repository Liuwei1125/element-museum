import { preview } from 'vite'
const server = await preview({
  configFile: false,
  build: { outDir: 'publish' },
  preview: { host: '127.0.0.1', port: Number(process.env.PORT || 5398), strictPort: true },
})
server.printUrls()
