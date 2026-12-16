import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react()],

    build: {
        outDir: '../server/public/react',
        emptyOutDir: false,

        rollupOptions: {
            input: 'src/commons/header-entry.jsx',

            output: {
                entryFileNames: 'header.js'
            }
        }
    }
});