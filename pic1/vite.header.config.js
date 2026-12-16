import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],
    build: {
        outDir: '../public/react',
        emptyOutDir: false,
        rollupOptions: {
            input: 'src/commons/header-entry.jsx',
            output: {
                entryFileNames: 'header.js'
            }
        }
    }
});