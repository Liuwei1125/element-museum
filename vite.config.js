import { defineConfig } from 'vite'

export default defineConfig(({ mode }) => {
  const offline = mode === 'offline'
  return {
    cacheDir: '.vite-museum',
    base: './',
    server: {
      host: '127.0.0.1',
      port: 5482,
      hmr: process.env.CAPTURE ? false : undefined,
      watch: { ignored: ['**/.research/**', '**/docs/screenshots/**', '**/offline/**', '**/dist/**'] },
    },
    optimizeDeps: {
      include: [
        'three',
        'lucide',
        'three/addons/geometries/RoundedBoxGeometry.js',
        'three/addons/math/ImprovedNoise.js',
        'three/addons/objects/MarchingCubes.js',
        'three/addons/utils/BufferGeometryUtils.js',
        'three/addons/geometries/ParametricGeometry.js',
        'three/addons/geometries/ConvexGeometry.js',
        'three/addons/modifiers/TessellateModifier.js',
      ],
    },
    build: {
      outDir: 'dist',
      chunkSizeWarningLimit: offline ? 70000 : 2600,
      cssCodeSplit: !offline,
      assetsInlineLimit: offline ? Number.MAX_SAFE_INTEGER : 0,
      reportCompressedSize: !offline,
      rollupOptions: {
        output: offline
          ? { inlineDynamicImports: true }
          : {
              // Reuse the reference light and renderer across releases. Both are
              // needed synchronously and Vite preloads them alongside the UI.
              manualChunks(id) {
                if (id.includes('/lighting/measuring.hdr')) return 'radiance'
                if (id.includes('/node_modules/three/')) return 'three'
              },
            },
      },
    },
  }
})
