import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],

  // Use relative paths for Chrome extension compatibility
  base: './',

  build: {
    // Output to dist directory
    outDir: 'dist',

    // Don't empty dist (we have other files there from tsc)
    emptyOutDir: false,

    // Generate sourcemaps for debugging
    sourcemap: true,

    // Multi-page build for sidepanel-v2
    rollupOptions: {
      input: {
        'sidepanel-v2': resolve(__dirname, 'src/pages/sidepanel-v2/index.html'),
      },
      output: {
        // Put everything in the same directory for simpler paths
        entryFileNames: 'pages/sidepanel-v2/[name].js',
        chunkFileNames: 'pages/sidepanel-v2/[name]-[hash].js',
        assetFileNames: 'pages/sidepanel-v2/[name]-[hash][extname]',
      },
    },

    // Target modern browsers (Chrome extension)
    target: 'esnext',

    // Minify for production
    minify: 'esbuild',
  },

  // Resolve aliases for cleaner imports
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
      '@components': resolve(__dirname, 'src/pages/sidepanel-v2/components'),
      '@hooks': resolve(__dirname, 'src/pages/sidepanel-v2/hooks'),
      '@runtime': resolve(__dirname, 'src/pages/sidepanel-v2/runtime'),
    },
  },

  // Server config for development
  server: {
    port: 3000,
    strictPort: false,
  },

  // Optimize deps for faster cold starts
  optimizeDeps: {
    include: ['react', 'react-dom'],
  },
});
