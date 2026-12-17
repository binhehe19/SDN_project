import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './commons/AuthContext';
import ProtectedRoute from './commons/ProtectedRoute';

import Header from './commons/Header';
import Home from './pages/Home';
import Login from './pages/Login';
import Profile from './pages/Profile';
import AdminDashboard from './pages/AdminDashboard';
import Register from './pages/Register';
import NotFound from './pages/404';
import ErrorPage from './pages/Error';
import Footer from './commons/Footer';
import UserMana from './pages/UsersMana';

function AppContent() {
    return (
        <>
            <Header />

            <Routes>
                <Route path="/" element={<Home />} />

                <Route path="/auth/login" element={<Login />} />

                <Route path="/auth/register" element={<Register />} />
                <Route path="/error" element={<ErrorPage />} />

                <Route
                    path="/profile"
                    element={
                        <ProtectedRoute>
                            <Profile />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/admin/users"
                    element={
                        <ProtectedRoute role="admin">
                            <UserMana />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/admin/dashboard"
                    element={
                        <ProtectedRoute role="admin">
                            <AdminDashboard />
                        </ProtectedRoute>
                    }
                />

                <Route path="*" element={<NotFound />} />
            </Routes>
            <Footer />
        </>
    );
}

function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <AppContent />
            </AuthProvider>
        </BrowserRouter>
    );
}

export default App;
