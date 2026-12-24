import { TURKEY_LOCATIONS } from '../data/locations';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';

export default function TripFormPage() {
    const { id } = useParams();
    const isEditMode = Boolean(id);
    const navigate = useNavigate();

    const [formData, setFormData] = useState({
        origin: '',
        destination: '',
        departureTime: '',
        availableSeats: 3,
        pricePerSeat: 150,
        description: '',
    });

    const [loading, setLoading] = useState(isEditMode);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isEditMode) return;

        const fetchTrip = async () => {
            setLoading(true);
            setError('');
            try {
                const response = await api.get(`/trips/${id}`);
                const trip = response.data;
                let localDateTime = '';
                if (trip.departureTime) {
                    const d = new Date(trip.departureTime);
                    localDateTime = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
                        .toISOString()
                        .slice(0, 16);
                }

                setFormData({
                    origin: trip.origin || '',
                    destination: trip.destination || '',
                    departureTime: localDateTime,
                    availableSeats: trip.availableSeats ?? 1,
                    pricePerSeat: trip.pricePerSeat ?? 0,
                    description: trip.description || '',
                });
            } catch (err) {
                setError('Yolculuk bilgileri yüklenemedi.');
            } finally {
                setLoading(false);
            }
        };

        fetchTrip();
    }, [id, isEditMode]);

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSaving(true);

        try {
            const payload = {
                origin: formData.origin.trim(),
                destination: formData.destination.trim(),
                departureTime: new Date(formData.departureTime).toISOString(),
                availableSeats: Number(formData.availableSeats),
                pricePerSeat: Number(formData.pricePerSeat),
                description: formData.description.trim() || null,
            };

            if (isEditMode) {
                await api.put(`/trips/${id}`, payload);
                navigate(`/trips/${id}`);
            } else {
                const response = await api.post('/trips', payload);
                navigate(`/trips/${response.data.id}`);
            }
        } catch (err) {
            setError(
                err.response?.data?.message || 'Yolculuk kaydedilirken bir hata oluştu.'
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <p className="status-text">Yükleniyor...</p>;

    return (
        <main className="page-container">
            <header className="navbar">
                <Link to={isEditMode ? `/trips/${id}` : '/trips'} className="btn-secondary">
                    ← Geri Dön
                </Link>
                <h1>{isEditMode ? 'Yolculuğu Düzenle' : 'Yeni Yolculuk Oluştur'}</h1>
            </header>

            {error && <div className="error-box">{error}</div>}

            <section className="detail-card">
                <form onSubmit={handleSubmit} className="trip-form">
                    <label htmlFor="origin">Nereden</label>
                    <input
                        id="origin"
                        name="origin"
                        type="text"
                        list="turkey-locations"
                        required
                        value={formData.origin}
                        onChange={handleChange}
                        placeholder="Örn: Çanakkale"
                        autoComplete="off"
                    />

                    <label htmlFor="destination">Nereye</label>
                    <input
                        id="destination"
                        name="destination"
                        type="text"
                        list="turkey-locations"
                        required
                        value={formData.destination}
                        onChange={handleChange}
                        placeholder="Örn: Tekirdağ - Çorlu"
                        autoComplete="off"
                    />

                    <datalist id="turkey-locations">
                        {TURKEY_LOCATIONS.map((loc) => (
                            <option key={loc} value={loc} />
                        ))}
                    </datalist>

                    <label htmlFor="departureTime">Kalkış Tarih ve Saati</label>
                    <input
                        id="departureTime"
                        name="departureTime"
                        type="datetime-local"
                        required
                        value={formData.departureTime}
                        onChange={handleChange}
                    />

                    <label htmlFor="availableSeats">Boş Koltuk Sayısı</label>
                    <input
                        id="availableSeats"
                        name="availableSeats"
                        type="number"
                        min={isEditMode ? 0 : 1}
                        max={10}
                        required
                        value={formData.availableSeats}
                        onChange={handleChange}
                    />

                    <label htmlFor="pricePerSeat">Koltuk Başı Ücret (₺)</label>
                    <input
                        id="pricePerSeat"
                        name="pricePerSeat"
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        value={formData.pricePerSeat}
                        onChange={handleChange}
                    />

                    <label htmlFor="description">Açıklama (İsteğe Bağlı)</label>
                    <textarea
                        id="description"
                        name="description"
                        rows={3}
                        maxLength={500}
                        value={formData.description}
                        onChange={handleChange}
                        placeholder="Buluşma noktası, bagaj durumu vb."
                    />

                    <button type="submit" className="btn-primary" disabled={saving}>
                        {saving
                            ? 'Kaydediliyor...'
                            : isEditMode
                                ? 'Değişiklikleri Kaydet'
                                : 'Yolculuğu Yayınla'}
                    </button>
                </form>
            </section>
        </main>
    );
}