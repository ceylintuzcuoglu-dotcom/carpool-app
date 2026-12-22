import { useEffect, useState } from "react";
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from "../context/AuthContext";

export default function TripsPage() {
    const { user, login, logout } = useAuth();

    const handleSwitchRole = async () => {
        try {
            const response = await api.post('/auth/switch-role');
            login(response.data);
            window.location.reload();
        } catch (err) {
            alert(err.response?.data?.message || 'Rol değiştirilirken hata oluştu.');
        }
    };

    const [trips, setTrips] = useState([]);
    const [origin, setOrigin] = useState('');
    const [destination, setDestination] = useState('');
    const [page, setPage] = useState(1);
    const pageSize = 6;
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchTrips = async (currentPage = page) => {
        setLoading(true);
        setError('');
        try {
            const params = { page: currentPage, pageSize };
            if (origin.trim()) params.origin = origin.trim();
            if (destination.trim()) params.destination = destination.trim();

            const response = await api.get('/trips', { params });
            setTrips(response.data);
        } catch (err) {
            setError('Yolculuklar yüklenirken bir hata oluştu.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchTrips(page);
    }, [page]);

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        fetchTrips(1);
    };

    const handleClear = () => {
        setOrigin('');
        setDestination('');
        setPage(1);
        setTimeout(() => fetchTrips(1), 0);
    };

    return (
        <main className="page-container">
            <header className="navbar">
                <h1>Carpool Yolculuklar</h1>
                <nav className="nav-actions">
                    <span>
                        {user?.fullName} ({user?.role})
                    </span>
                    {(user?.role === 'Driver' || user?.role === 'Admin') && (
                        <Link to="/trips/new" className="btn-primary">
                            + Yeni Yolculuk
                        </Link>
                    )}

                    <button onClick={handleSwitchRole} className="btn-secondary">
                        {user?.role === 'Driver' ? 'Yolcu Moduna Geç' : 'Sürücü Moduna Geç'}
                    </button>

                    <button onClick={logout} className="btn-secondary">
                        Çıkış Yap
                    </button>
                </nav>
            </header>

            <section className="filter-section">
                <form onSubmit={handleSearch} className="filter-form">
                    <input 
                        type="text"
                        placeholder="Nereden (örn: Çanakkale)"
                        value={origin}
                        onChange={(e) => setOrigin(e.target.value)}
                    />
                    <input 
                        type="text"
                        placeholder="Nereye (örn: Çorlu)"
                        value={destination}
                        onChange={(e) => setDestination(e.target.value)}
                    />
                    <button type="submit">Ara / Filtrele</button>
                    <button type="button" className="btn-secondary" onClick={handleClear}>
                        Temizle
                    </button>
                </form>
            </section>

            {error && <div className="error-box">{error}</div>}

            {loading ? ( 
                <p className="status-text">Yolculuklar yükleniyor...</p>
            ) : trips.length === 0 ? (
                <p className="status-text">Kriterlere uygun yolculuk bulunamadı😞</p>
            ) : (
                <section className="trip-grid">
                    {trips.map((trip) => (
                        <article key={trip.id} className="trip-card">
                            <h2>
                                {trip.origin} → {trip.destination}
                            </h2>
                            <p>
                                <strong>Kalkış:</strong>{' '}
                                {new Date(trip.departureTime).toLocaleString('tr-TR')}
                            </p>
                            <p>
                                <strong>Sürücü:</strong> {trip.driverName}
                            </p>
                            <p>
                                <strong>Boş Koltuk:</strong> {trip.availableSeats} |{' '}
                                <strong>Ücret:</strong> {trip.pricePerSeat} ₺
                            </p>
                            <Link to={`/trips/${trip.id}`} className="btn-link">
                                Detayları Gör →
                            </Link>
                        </article>
                    ))}
                </section>
            )}

            <footer className="pagination">
                <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                    ← Önceki
                </button>
                <span>Sayfa {page}</span>
                <button
                    disabled={trips.length < pageSize}
                    onClick={() => setPage((p) => p + 1)}
                >
                    Sonraki →
                </button>
            </footer>
        </main> 
    );
}