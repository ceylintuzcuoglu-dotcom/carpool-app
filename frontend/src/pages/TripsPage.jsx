import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import RouteMap from '../components/RouteMap';
import IncomingReservations from '../components/IncomingReservations';
import { TURKEY_LOCATIONS } from '../data/locations';

export default function TripsPage() {
  const { user, login, logout } = useAuth();
  const [trips, setTrips] = useState([]);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 10;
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
      setSelectedTrip(response.data.length > 0 ? response.data[0] : null);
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

  const handleSwitchRole = async () => {
    const newRole = user?.role === 'Driver' ? 'Passenger' : 'Driver';
    try {
      const response = await api.put('/auth/role', { role: newRole });
      login(response.data);
    } catch (err) {
      setError('Rol değiştirilirken bir hata oluştu.');
    }
  };

  return (
    <main className="yoldash-shell">
      {/* ÜST BAR (NAVBAR) + YOLDASH LOGOSU */}
      <header className="yd-navbar">
        <Link to="/trips" className="yd-logo">
          <svg
            width="36"
            height="36"
            viewBox="0 0 36 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="yd-logo-svg"
          >
            <path
              d="M18 3C11.37 3 6 8.37 6 15C6 23.25 18 33 18 33C18 33 30 23.25 30 15C30 8.37 24.63 3 18 3Z"
              fill="#7C3AED"
            />
            <path
              d="M11 16.5C11 15.12 12.12 14 13.5 14H22.5C23.88 14 25 15.12 25 16.5V19H11V16.5Z"
              fill="#FFFFFF"
            />
            <path
              d="M13 14L14.8 10.8C15.15 10.2 15.8 9.8 16.5 9.8H19.5C20.2 9.8 20.85 10.2 21.2 10.8L23 14H13Z"
              fill="#EDE9FE"
            />
            <circle cx="14.5" cy="19.5" r="2" fill="#FACC15" />
            <circle cx="21.5" cy="19.5" r="2" fill="#FACC15" />
          </svg>
          <span className="yd-logo-text">yoldash</span>
        </Link>

        <nav className="yd-nav-actions">
          <span className="yd-user-name">{user?.fullName}</span>
          <button
            type="button"
            onClick={handleSwitchRole}
            className="yd-btn-role"
          >
            {user?.role === 'Driver' ? 'Yolcu Modu' : 'Sürücü Modu'}
          </button>
          {(user?.role === 'Driver' || user?.role === 'Admin') && (
            <Link to="/trips/new" className="yd-btn-new">
              + Yeni Yolculuk
            </Link>
          )}
          <Link to="/reservations" className="yd-btn-new">
            Rezervasyonlarım
          </Link>
          <button onClick={logout} className="yd-btn-logout">
            Çıkış Yap
          </button>
        </nav>
      </header>

      {/* HERO BANNER */}
      <section className="yd-hero-banner">
        <div className="yd-hero-content">
          <h1>Aynı Yöne Gidenler yoldash&apos;ta Buluşuyor!</h1>
          <p>Öğrenci ve yolcular için hızlı, güvenli ve ekonomik ortak yolculuk ağı.</p>
        </div>
      </section>

      {/* MOR ÇERÇEVELİ, SARI BUTONLU ARAMA ÇUBUĞU */}
      <section className="yd-search-wrapper">
        <form onSubmit={handleSearch} className="yd-search-bar">
          <div className="yd-search-field">
            <span className="yd-search-icon">🔍</span>
            <input
              type="text"
              list="turkey-locations"
              placeholder="Nereden (örn: Çorlu)"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              autoComplete="off"
            />
          </div>
          <div className="yd-search-field">
            <span className="yd-search-icon">⇄</span>
            <input
              type="text"
              list="turkey-locations"
              placeholder="Nereye (örn: Çanakkale)"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              autoComplete="off"
            />
          </div>
          <datalist id="turkey-locations">
            {TURKEY_LOCATIONS.map((loc) => (
              <option key={loc} value={loc} />
            ))}
          </datalist>
          <button type="submit" className="yd-btn-search">
            Ara
          </button>
          {(origin || destination) && (
            <button type="button" className="yd-btn-clear" onClick={handleClear}>
              ✕
            </button>
          )}
        </form>
      </section>

      {error && <div className="error-box">{error}</div>}

      {/* 2 SÜTUNLU ANA DÜZEN: SOLDA SABİT HARİTA, SAĞDA 3 SÜTUNLU KARTLAR */}
      <section className="yd-main-layout">
        <aside className="yd-map-column">
          {selectedTrip ? (
            <RouteMap
              origin={selectedTrip.origin}
              destination={selectedTrip.destination}
            />
          ) : (
            <div className="yd-map-empty">
              Haritayı görmek için bir yolculuk seçin.
            </div>
          )}
        </aside>

        <div className="yd-cards-column">
          {loading ? (
            <p className="status-text">Yolculuklar yükleniyor...</p>
          ) : trips.length === 0 ? (
            <p className="status-text">Kriterlere uygun yolculuk bulunamadı.</p>
          ) : (
            <div className="yd-trip-grid">
              {trips.map((trip) => {
                const isSelected = selectedTrip?.id === trip.id;
                return (
                  <article
                    key={trip.id}
                    className={`yd-trip-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedTrip(trip)}
                  >
                    <div className="yd-card-top">
                      <h2>
                        {trip.origin} → {trip.destination}
                      </h2>
                      <p className="yd-card-time">
                        🕒{' '}
                        {new Date(trip.departureTime).toLocaleString('tr-TR', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>

                    <div className="yd-card-mid">
                      <span className="yd-driver-name">👤 {trip.driverName}</span>
                      <span className="yd-price-badge">{trip.pricePerSeat} ₺</span>
                    </div>

                    <div className="yd-card-bottom">
                      <span className="yd-seat-badge">
                        {trip.availableSeats} Koltuk Boş
                      </span>
                      <Link
                        to={`/trips/${trip.id}`}
                        className="yd-btn-join"
                        onClick={(e) => e.stopPropagation()}
                      >
                        Yolculuğa Katıl →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          <footer className="pagination">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              ← Önceki
            </button>
            <span className="page-pill">Sayfa {page}</span>
            <button
              disabled={trips.length < pageSize}
              onClick={() => setPage((p) => p + 1)}
            >
              Sonraki →
            </button>
          </footer>
        </div>
      </section>

      {(user?.role === 'Driver' || user?.role === 'Admin') && (
        <IncomingReservations onStatusChanged={() => fetchTrips(page)} />
      )}
    </main>
  );
}