import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const STATUS_LABELS = {
  Pending: 'Beklemede',
  Confirmed: 'Onaylandı',
  Cancelled: 'Reddedildi / İptal',
};

export default function MyReservationsPage() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/reservations/my')
      .then((res) => setReservations(res.data))
      .catch(() => setError('Rezervasyonlar yüklenemedi.'))
      .finally(() => setLoading(false));
  }, []);

  const handleCancel = async (id) => {
    if (!window.confirm('Rezervasyonu iptal etmek istediğinize emin misiniz?')) return;
    setError('');
    try {
      await api.delete(`/reservations/${id}`);
      setReservations((list) => list.filter((r) => r.id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Rezervasyon iptal edilemedi.');
    }
  };

  return (
    <main className="page-container">
      <header className="navbar">
        <Link to="/trips" className="btn-secondary">
          ← Yolculuklara Dön
        </Link>
        <h1>Rezervasyonlarım</h1>
      </header>

      {error && <div className="error-box">{error}</div>}

      {loading ? (
        <p className="status-text">Yükleniyor...</p>
      ) : reservations.length === 0 ? (
        !error && <p className="status-text">Henüz rezervasyonunuz yok.</p>
      ) : (
        <div className="requests-list">
          {reservations.map((r) => (
            <article key={r.id} className="request-card">
              <div className="request-main">
                <strong>
                  {r.origin} → {r.destination}
                </strong>
                <span>
                  {r.seatsBooked} koltuk · {r.totalPrice} ₺
                </span>
                <small>{new Date(r.departureTime).toLocaleString('tr-TR')}</small>
              </div>

              <div className="request-actions">
                <span className={`status-pill status-${r.status.toLowerCase()}`}>
                  {STATUS_LABELS[r.status] ?? r.status}
                </span>
                <button type="button" className="btn-secondary" onClick={() => handleCancel(r.id)}>
                  İptal Et
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}