import React from "react";
import { useState } from 'react';
import { useAuth } from '../commons/AuthContext';
import { useNavigate } from 'react-router-dom';

const Login = async () => {

    const { login } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        try {

            if (!email.trim()) {
                setError('Email dang bi de trong');
                return;
            };

            if (!emailRegex.test(email.trim())) {
                setError('Invalid email format');
                return;
            }

            if (!password.trim()) {
                setError('Password dang bi de trong');
                return;
            };

            await login(email, password);

            // Login thanh cong
            navigate('/');
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <>
            <Row>
                <Col md={5}>
                    <h3 class="mb-3">Đăng nhập</h3>
                    {/* <% if (error) { %><div class="alert alert-danger"><%= error %></div><% } %> */}
                    <form onSubmit={handleSubmit}>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="Email"
                        />
                        <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Password"
                        />
                        {error && <p>{error}</p>}
                        <button type="submit">Login</button>
                    </form>
                    {/* <a class="d-inline-block mt-3" href="/auth/forgot-password">Quên mật khẩu?</a> */}
                </Col>
            </Row>
        </>
    );
};

export default Login;