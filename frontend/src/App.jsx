import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthPage from './pages/AuthPage';
import TripsPage from './pages/TripsPage';
import TripDetailPage from './pages/TripDetailPage';
import TripFormPage from './pages/TripFormPage';
import MyReservationsPage from './pages/MyReservationsPage';
import './App.css';

function ProtectedRoute({ children }) {
    const { user } = useAuth();
    return user ? children : <Navigate to="/auth" replace />;
}

export default function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    <Route path="/auth" element={<AuthPage />} />
                    <Route
                        path="/trips"
                        element={
                            <ProtectedRoute>
                                <TripsPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/trips/new"
                        element={
                            <ProtectedRoute>
                                <TripFormPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/trips/edit/:id"
                        element={
                            <ProtectedRoute>
                                <TripFormPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/trips/:id"
                        element={
                            <ProtectedRoute>
                                <TripDetailPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/reservations"
                        element={
                            <ProtectedRoute>
                                <MyReservationsPage />
                            </ProtectedRoute>
                        }
                    />
                    <Route path="*" element={<Navigate to="/trips" replace />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}