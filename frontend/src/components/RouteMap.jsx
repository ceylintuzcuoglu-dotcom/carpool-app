export default function RouteMap({ origin, destination }) {
  if (!origin || !destination) return null;

  const mapUrl = `https://maps.google.com/maps?saddr=${encodeURIComponent(
    origin + ', Türkiye'
  )}&daddr=${encodeURIComponent(destination + ', Türkiye')}&output=embed`;

  return (
    <section className="route-map-card">
      <div className="route-map-header">
        <h3>
          🗺️ Canlı Rota Haritası: {origin} → {destination}
        </h3>
        <a
          href={`https://www.google.com/maps/dir/${encodeURIComponent(
            origin + ', Türkiye'
          )}/${encodeURIComponent(destination + ', Türkiye')}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-clear"
        >
          Google Haritalar'da Aç ↗
        </a>
      </div>

      <div className="map-wrapper">
        <iframe
          title={`${origin} - ${destination} Haritası`}
          src={mapUrl}
          width="100%"
          height="320"
          style={{ border: 0, borderRadius: '14px', display: 'block' }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </section>
  );
}