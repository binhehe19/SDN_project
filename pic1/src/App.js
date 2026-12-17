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
import ExamHomePage from './pages/exams/ExamHomePage';
import TakeExamPage from './pages/exams/TakeExamPage';
import ExamResultPage from './pages/exams/ExamResultPage';
import ExamHistoryPage from './pages/exams/ExamHistoryPage';
import WrongQuestionsPage from './pages/exams/WrongQuestionsPage';
import AdminExamListPage from './pages/admin/exams/AdminExamListPage';
import AdminExamFormPage from './pages/admin/exams/AdminExamFormPage';
import AdminResultListPage from './pages/admin/results/AdminResultListPage';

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
                    path="/admin/dashboard"
                    element={
                        <ProtectedRoute role="admin">
                            <AdminDashboard />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/exams"
                    element={
                        <ProtectedRoute>
                            <ExamHomePage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/exams/random"
                    element={
                        <ProtectedRoute>
                            <TakeExamPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/exams/:id/take"
                    element={
                        <ProtectedRoute>
                            <TakeExamPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/exams/results/:id"
                    element={
                        <ProtectedRoute>
                            <ExamResultPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/exams/history"
                    element={
                        <ProtectedRoute>
                            <ExamHistoryPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/exams/wrong-questions"
                    element={
                        <ProtectedRoute>
                            <WrongQuestionsPage />
                        </ProtectedRoute>
                    }
                />

                <Route
                    path="/admin/exams"
                    element={
                        <ProtectedRoute role="admin">
                            <AdminExamListPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/admin/exams/create"
                    element={
                        <ProtectedRoute role="admin">
                            <AdminExamFormPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/admin/exams/:id/edit"
                    element={
                        <ProtectedRoute role="admin">
                            <AdminExamFormPage />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path="/admin/results"
                    element={
                        <ProtectedRoute role="admin">
                            <AdminResultListPage />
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
