import React from 'react';
import { createRoot } from 'react-dom/client';
import Header from './Header.jsx';
import { AuthProvider } from './AuthContext.jsx';

const container = document.getElementById('header-root');

if (container) {
    createRoot(container).render(
        <AuthProvider>
            <Header embedded={true} />
        </AuthProvider>
    );
}