import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function TripDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [trip, setTrip] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [seatsBooked, setSeatsBooked] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const isOwnerOrAdmin =
    user && (user.role === 'Admin' || (trip && user.userId === trip.driverId));

  const fetchTripDetails = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/trips/${id}`);
      const tripData = response.data;
      setTrip(tripData);

      // Yetkili kullanıcıysa (sürücü veya Admin) rezervasyonları getir
      if (
        user &&
        (user.role === 'Admin' || user.userId === tripData.driverId)
      ) {
        const resResponse = await api.get(`/reservations/trip/${id}`);
        setReservations(resResponse.data);
      }
    } catch (err) {
      setError('Yolculuk bilgileri yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTripDetails();
  }, [id]);

  const handleBook = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/reservations', {
        tripId: Number(id),
        seatsBooked: Number(seatsBooked),
      });
      setMessage('Rezervasyon talebiniz başarıyla oluşturuldu!😊');
      fetchTripDetails();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Rezervasyon oluşturulurken hata oluştu.😑'
      );
    }
  };

  const handleUpdateStatus = async (reservationId, status) => {
    setError('');
    setMessage('');
    try {
      await api.put(`/reservations/${reservationId}/status`, { status });
      setMessage(`Rezervasyon durumu "${status}" olarak güncellendi.✓`);
      fetchTripDetails();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Durum güncellenirken hata oluştu.😑'
      );
    }
  };

  const handleDeleteTrip = async () => {
    if (!window.confirm('Bu yolculuğu silmek istediğinize emin misiniz?')) return;
    try {
      await api.delete(`/trips/${id}`);
      navigate('/trips');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Yolculuk silinirken hata oluştu. 🙁'
      );
    }
  };

  if (loading) return <p className="status-text">Yükleniyor...</p>;
  if (!trip) return <p className="status-text">Yolculuk bulunamadı.🙁</p>;

  return (
    <main className="page-container">
      <header className="navbar">
        <Link to="/trips" className="btn-secondary">
          ← Yolculuklara Dön
        </Link>
        <h1>Yolculuk Detayı</h1>
      </header>

      {error && <div className="error-box">{error}</div>}
      {message && <div className="success-box">{message}</div>}

      <section className="detail-card">
        <h2>
          {trip.origin} → {trip.destination}
        </h2>
        <p>
          <strong>Kalkış Zamanı:</strong>{' '}
          {new Date(trip.departureTime).toLocaleString('tr-TR')}
        </p>
        <p>
          <strong>Sürücü:</strong> {trip.driverName}
        </p>
        <p>
          <strong>Boş Koltuk:</strong> {trip.availableSeats}
        </p>
        <p>
          <strong>Koltuk Başı Ücret:</strong> {trip.pricePerSeat} TL
        </p>
        {trip.description && (
          <p>
            <strong>Açıklama:</strong> {trip.description}
          </p>
        )}

        {isOwnerOrAdmin && (
          <div className="action-row">
            <Link to={`/trips/edit/${trip.id}`} className="btn-primary">
              Düzenle
            </Link>
            <button onClick={handleDeleteTrip} className="btn-danger">
              Yolculuğu Sil
            </button>
          </div>
        )}
      </section>

      {/* Yolcu / Admin Rezervasyon Formu */}
      {user &&
        (user.role === 'Passenger' || user.role === 'Admin') &&
        user.userId !== trip.driverId && (
          <section className="detail-card">
            <h3>Rezervasyon Yap</h3>
            {trip.availableSeats > 0 ? (
              <form onSubmit={handleBook} className="inline-form">
                <label htmlFor="seatsBooked">Koltuk Sayısı:</label>
                <input
                  id="seatsBooked"
                  type="number"
                  min={1}
                  max={trip.availableSeats}
                  value={seatsBooked}
                  onChange={(e) => setSeatsBooked(e.target.value)}
                />
                <span className="price-preview">
                  Toplam: {seatsBooked * trip.pricePerSeat} TL
                </span>
                <button type="submit" className="btn-primary">
                  Rezervasyon Oluştur
                </button>
              </form>
            ) : (
              <p className="status-text">Bu yolculukta boş koltuk kalmamış.🙁</p>
            )}
          </section>
        )}

      {/* Sürücü / Admin Gelen Rezervasyonlar Listesi */}
      {isOwnerOrAdmin && (
        <section className="detail-card">
          <h3>Gelen Rezervasyon Talepleri ({reservations.length})</h3>
          {reservations.length === 0 ? (
            <p className="status-text">Henüz rezervasyon talebi yok.</p>
          ) : (
            <div className="reservation-list">
              {reservations.map((r) => (
                <article key={r.id} className="reservation-item">
                  <div>
                    <strong>{r.passengerName}</strong> - {r.seatsBooked} koltuk ({r.totalPrice} TL)
                    <br />
                    <small>
                      Durum: <strong>{r.status}</strong>
                    </small>
                  </div>
                  <div className="action-row">
                    {r.status !== 'Confirmed' && (
                      <button
                        className="btn-primary"
                        onClick={() => handleUpdateStatus(r.id, 'Confirmed')}
                      >
                        Onayla
                      </button>
                    )}
                    {r.status !== 'Cancelled' && (
                      <button
                        className="btn-danger"
                        onClick={() => handleUpdateStatus(r.id, 'Cancelled')}
                      >
                        İptal Et
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}