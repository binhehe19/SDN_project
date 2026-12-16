import {createContext, useContext, useEffect, useState} from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Kiểm tra đăng nhập khi React khởi chạy
    useEffect(() => {
        const checkAuth = async () => {
            try {
                const res = await fetch('/api/auth/me', {
                    credentials: 'include'
                });

                if (!res.ok) {
                    setCurrentUser(null);
                    return;
                }

                const data = await res.json();
                setCurrentUser(data.user);

            } catch (error) {
                console.error('Authentication error:', error);
                setCurrentUser(null);
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
    }, []);

    // Login
    const login = async (email, password) => {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: 'include',
            body: JSON.stringify({ email, password })
        });

        const data = await res.json();

        if (!res.ok) {
            throw new Error(data.message || 'Login failed');
        }

        setCurrentUser(data.user);
        return data;
    };

    const register = async (form) => {
        const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: JSON.stringify(form)
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Registration failed');
        setCurrentUser(data.user);
        return data;
    };

    // Logout
    const logout = async () => {
        const res = await fetch('/api/auth/logout', {
            method: 'POST',
            credentials: 'include'
        });

        if (!res.ok) {
            throw new Error('Logout failed');
        }

        setCurrentUser(null);
    };

    const updateCurrentUser = (user) => setCurrentUser(user);

    return (
        <AuthContext.Provider
            value={{ currentUser, loading, login, register, logout, updateCurrentUser }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
