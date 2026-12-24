import { useEffect, useState, useCallback } from 'react';
import api from '../services/api';

const STATUS_LABELS = {
  Pending: 'Beklemede',
  Confirmed: 'Onaylandı',
  Cancelled: 'Reddedildi / İptal',
};

export default function IncomingReservations({ onStatusChanged }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const fetchIncoming = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await api.get('/reservations/incoming');
      setRequests(res.data);
    } catch {
      setError('Rezervasyon istekleri alınamadı.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchIncoming(false);
    // Yeni istek düştüğünde ekranda görünmesi için hafif yoklama
    const timer = setInterval(() => fetchIncoming(true), 15000);
    return () => clearInterval(timer);
  }, [fetchIncoming]);

  const handleStatus = async (id, status) => {
    setBusyId(id);
    setError('');
    try {
      await api.put(`/reservations/${id}/status`, { status });
      await fetchIncoming(true);
      onStatusChanged?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Durum güncellenemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'Pending').length;

  return (
    <section className="requests-section">
      <div className="requests-header">
        <h2>
          Rezervasyon İstekleri
          {pendingCount > 0 && <span className="requests-badge">{pendingCount} yeni</span>}
        </h2>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => fetchIncoming(false)}
          disabled={loading}
        >
          Yenile
        </button>
      </div>

      {error && <div className="error-box">{error}</div>}

      {loading ? (
        <p className="status-text">İstekler yükleniyor...</p>
      ) : requests.length === 0 ? (
        <p className="status-text">Henüz rezervasyon isteği yok.</p>
      ) : (
        <div className="requests-list">
          {requests.map((req) => (
            <article key={req.id} className="request-card">
              <div className="request-main">
                <strong>
                  {req.origin} → {req.destination}
                </strong>
                <span>
                  Yolcu: <strong>{req.passengerName}</strong> · {req.seatsBooked} koltuk ·{' '}
                  {req.totalPrice} ₺
                </span>
                <small>{new Date(req.departureTime).toLocaleString('tr-TR')}</small>
              </div>

              <div className="request-actions">
                <span className={`status-pill status-${req.status.toLowerCase()}`}>
                  {STATUS_LABELS[req.status] ?? req.status}
                </span>

                {req.status !== 'Confirmed' && (
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={busyId === req.id}
                    onClick={() => handleStatus(req.id, 'Confirmed')}
                  >
                    Onayla
                  </button>
                )}

                {req.status !== 'Cancelled' && (
                  <button
                    type="button"
                    className="btn-secondary"
                    disabled={busyId === req.id}
                    onClick={() => handleStatus(req.id, 'Cancelled')}
                  >
                    Reddet
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}