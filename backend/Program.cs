using System.Text;
using backend.Data;
using backend.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// CORS ayarı (Codespaces / farklı porttan gelen istekler için)
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.AllowAnyOrigin()
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// Veritabanı bağlantısı
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// JWT Token servisi
builder.Services.AddScoped<TokenService>();

// JWT kimlik doğrulama ayarları
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("Jwt:Key appsettings.json icinde bulunamadi.");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
        };
    });

builder.Services.AddAuthorization();

var app = builder.Build();

// Veritabanı tablolarını otomatik oluştur
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();

    // Deneme icin ornek kullanicilar (yalnizca gelistirme ortaminda)
    if (app.Environment.IsDevelopment() && !db.Users.Any(u => u.Email == "surucu@yoldash.com"))
    {
        var hash = BCrypt.Net.BCrypt.HashPassword("Ornek123!");
        var driver = new backend.Models.User { FullName = "Örnek Sürücü", Email = "surucu@yoldash.com", PasswordHash = hash, Role = "Driver" };
        db.Users.Add(driver);
        if (!db.Users.Any(u => u.Email == "yolcu@yoldash.com"))
            db.Users.Add(new backend.Models.User { FullName = "Örnek Yolcu", Email = "yolcu@yoldash.com", PasswordHash = hash, Role = "Passenger" });
        db.Trips.Add(new backend.Models.Trip { Driver = driver, Origin = "Çorlu", Destination = "İstanbul", DepartureTime = DateTime.UtcNow.AddDays(30), AvailableSeats = 3, PricePerSeat = 200 });
        db.SaveChanges();
    }
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// app.UseHttpsRedirection(); // Docker HTTP üzerinde çalıştığı için kapalı kalsın
app.UseCors("AllowFrontend"); // UseAuthentication'dan ÖNCE olmalı!
app.UseAuthentication(); // UseAuthorization'dan ÖNCE olmalı!
app.UseAuthorization();
app.MapControllers();

app.Run();
