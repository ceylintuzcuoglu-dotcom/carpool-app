import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({
        fullName: '',
        email: '',
        password: '',
        role: 'Passenger',
    });

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const endpoint = isLogin ? '/auth/login' : '/auth/register';
            const payload = isLogin
                ? { email: formData.email, password: formData.password }
                : formData;

            const response = await api.post(endpoint, payload);
            login(response.data);
            navigate('/trips');
        } catch (err) {
            setError(
                err.response?.data?.message || 'işlem başarısız. Bilgilerinizi kontrol edin.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="auth-container">
            <section className="auth-card">
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '12px' }}>
                    <img src="/yoldash-logo.png" alt="yoldash" style={{ height: '64px', marginBottom: '6px' }} />
                    <h1 style={{ margin: 0, fontSize: '2rem' }}>
                        <strong style={{ fontWeight: 800, color: '#6b21a8' }}>yol</strong>
                        <span style={{ fontWeight: 400, color: '#06b6d4' }}>dash</span>
                    </h1>
                    <p className="subtitle" style={{ marginTop: '4px' }}>
                        {isLogin ? 'Hesabına giriş yap' : 'Yeni hesap oluştur'}
                    </p>
                </div>

                {error && <div className="error-box">{error}</div>}

                <form onSubmit={handleSubmit}>
                    {!isLogin && (
                        <>
                            <label htmlFor="fullName">Ad Soyad</label>
                            <input
                                id="fullName"
                                name="fullName"
                                type="text"
                                required
                                value={formData.fullName}
                                onChange={handleChange}
                                placeholder="Örn: Ceylin Tuzcuoğlu"
                            />

                            <label htmlFor="role">Rolünüz</label>
                            <select
                                id="role"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                            >
                                <option value="Passenger">Yolcu (Passenger)</option>
                                <option value="Driver">Sürücü (Driver)</option>
                            </select>
                        </>
                    )}

                    <label htmlFor="email">E-posta</label>
                    <input
                        id="email"
                        name="email"
                        type="email"
                        required
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="ornek@mail.com"
                    />

                    <label htmlFor="password">Şifre</label>
                    <input
                        id="password"
                        name="password"
                        type="password"
                        required
                        minLength={6}
                        value={formData.password}
                        onChange={handleChange}
                        placeholder="En az 6 karakter"
                    />

                    <button type="submit" disabled={loading}>
                        {loading ? 'İşleniyor...' : isLogin ? 'Giriş Yap' : 'Hesap Oluştur'}
                    </button>
                </form>

                <p className="toggle-text">
                    {isLogin ? 'Hesabınız yok mu?' : 'Zaten hesabınız var mı?'}{' '}
                    <button
                        type="button"
                        className="link-button"
                        onClick={() => {
                            setIsLogin(!isLogin);
                            setError('');
                        }}
                    >
                        {isLogin ? 'Kayıt Ol' : 'Giriş Yap'}
                    </button>
                </p>
            </section>
        </main>
    );
}