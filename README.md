# yoldash

Aynı yöne gidenleri buluşturan bir yolculuk paylaşım (carpool) web uygulaması. Sürücüler yolculuk ilanı açar, yolcular koltuk ayırtır, sürücü isteği onaylar veya reddeder.

## Özellikler

- E-posta ve şifre ile kayıt ve giriş (JWT)
- Sürücü ve yolcu modu arasında geçiş
- Yolculuk oluşturma, düzenleme ve silme
- Kalkış ve varış yerine göre arama, sayfalama
- Seçilen yolculuğun rotasını Google Haritalar'da gösterme
- Koltuk rezervasyonu, sürücü için onaylama ve reddetme
- “Rezervasyonlarım” sayfasında durum takibi ve iptal
- Geçmiş yolculukların gizlenmesi ve rezervasyona kapatılması

## Kullanılan Teknolojiler

| Katman | Teknoloji |
|---|---|
| Arayüz | React, Vite, React Router, Axios |
| Sunucu | ASP.NET Core Web API (.NET 10), Entity Framework Core |
| Veritabanı | PostgreSQL 16 |
| Çalıştırma | Docker Compose, Nginx |

## Kurulum ve Çalıştırma

Gerekenler: Docker ve Docker Compose. Tek komut yeterlidir:

```bash
docker compose up --build
```

Arayüz: http://localhost:3000 · API: http://localhost:8080/api · Swagger: http://localhost:8080/swagger

Veritabanı şifresi ve JWT anahtarı ilk çalıştırmada otomatik üretilir ve depoya yazılmaz. İsterseniz `.env` dosyasında `POSTGRES_PASSWORD` ve `JWT_KEY` ile kendi değerlerinizi verebilirsiniz.

**GitHub Codespaces:** **Ports** sekmesinde 8080 portunu **Public** yapın.

## Örnek Kullanıcılar

| Rol | E-posta | Şifre |
|---|---|---|
| Sürücü | surucu@yoldash.com | Ornek123! |
| Yolcu | yolcu@yoldash.com | Ornek123! |

## Testler

```bash
docker run --rm -v "$PWD":/src:ro mcr.microsoft.com/dotnet/sdk:10.0 sh -c "cp -r /src /tmp/w && cd /tmp/w && dotnet test tests/backend.Tests"
```

## Veritabanı ve Güvenlik

- Tablolar uygulama açılırken EF Core ile oluşturulur; şema betiği `database/schema.sql` dosyasındadır.
- Sorgular EF Core ile parametreli çalışır, girdiler sunucuda doğrulanır, React çıktıları kodlayarak XSS’i önler.
- Şifreler bcrypt ile hash’lenir.

## Ekran Görüntüleri

![Giriş](docs/giris.png)
![Liste](docs/liste.png)
![Detay](docs/detay.png)
![Yolculuk ekleme](docs/form.png)
![Rezervasyonlarım](docs/rezervasyonlar.png)

## Yapay Zekâ Kullanımı

Claude (Anthropic); kod incelemesi, hata düzeltmeleri, Rezervasyonlarım sayfası, koltuk ve tarih kontrolleri, Docker Compose düzeni, örnek veriler, şema betiği, testler ve README hazırlanırken kullanılmıştır.

## Kullanım

1. Kayıt olurken sürücü veya yolcu rolünü seçin.
2. Sürücü modunda **+ Yeni Yolculuk** ile ilan açın.
3. Yolcu modunda **Yolculuğa Katıl** ile koltuk ayırtın.
4. Sürücü, ana sayfanın altındaki **Rezervasyon İstekleri** bölümünden onaylar veya reddeder.
5. Yolcu, sonucu **Rezervasyonlarım** sayfasından takip eder.

## API Uç Noktaları

| Metot | Adres | Açıklama |
|---|---|---|
| POST | `/api/auth/register` | Kayıt |
| POST | `/api/auth/login` | Giriş |
| PUT | `/api/auth/role` | Rol değiştirme |
| GET | `/api/trips` | Yolculukları listeleme ve arama |
| GET | `/api/trips/{id}` | Yolculuk detayı |
| POST | `/api/trips` | Yolculuk oluşturma |
| PUT | `/api/trips/{id}` | Yolculuk güncelleme |
| DELETE | `/api/trips/{id}` | Yolculuk silme |
| POST | `/api/reservations` | Rezervasyon isteği |
| GET | `/api/reservations/my` | Kendi rezervasyonlarım |
| GET | `/api/reservations/incoming` | Sürücüye gelen istekler |
| PUT | `/api/reservations/{id}/status` | Onaylama veya reddetme |
| DELETE | `/api/reservations/{id}` | Rezervasyon iptali |

## Proje Yapısı

```
carpool-app/
├── backend/          # ASP.NET Core API
│   ├── Controllers/
│   ├── Data/
│   ├── DTOs/
│   ├── Models/
│   └── Services/
├── frontend/         # React arayüzü
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       └── services/
└── docker-compose.yml
```
