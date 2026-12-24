using System.Security.Claims;
using backend.Controllers;
using backend.Data;
using backend.DTOs;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Xunit;

public class ApiTests : IDisposable
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");
    private readonly AppDbContext _db;

    public ApiTests()
    {
        _connection.Open();
        _db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(_connection).Options);
        _db.Database.EnsureCreated();
    }

    public void Dispose()
    {
        _db.Dispose();
        _connection.Dispose();
    }

    private AuthController Auth()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["Jwt:Key"] = new string('x', 64),
            ["Jwt:Issuer"] = "test",
            ["Jwt:Audience"] = "test"
        }).Build();
        return new AuthController(_db, new TokenService(config));
    }

    private ReservationsController Reservations(int userId) => new(_db)
    {
        ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(new ClaimsIdentity(
                    new[] { new Claim(ClaimTypes.NameIdentifier, userId.ToString()) }, "test"))
            }
        }
    };

    private static RegisterRequest NewUser() =>
        new() { FullName = "Test", Email = "test@mail.com", Password = "Sifre123", Role = "Passenger" };

    private (Trip trip, User passenger) Seed(int daysFromNow = 1)
    {
        var driver = new User { FullName = "Surucu", Email = "s@mail.com", PasswordHash = "x", Role = "Driver" };
        var passenger = new User { FullName = "Yolcu", Email = "y@mail.com", PasswordHash = "x" };
        var trip = new Trip { Driver = driver, Origin = "A", Destination = "B", DepartureTime = DateTime.UtcNow.AddDays(daysFromNow), AvailableSeats = 2, PricePerSeat = 100 };
        _db.AddRange(passenger, trip);
        _db.SaveChanges();
        return (trip, passenger);
    }

    private int SeatsLeft(int tripId) => _db.Trips.AsNoTracking().Single(t => t.Id == tripId).AvailableSeats;

    [Fact]
    public async Task Register_HashesPassword()
    {
        await Auth().Register(NewUser());

        var user = _db.Users.Single();
        Assert.NotEqual("Sifre123", user.PasswordHash);
        Assert.True(BCrypt.Net.BCrypt.Verify("Sifre123", user.PasswordHash));
    }

    [Fact]
    public async Task Register_RejectsDuplicateEmail()
    {
        await Auth().Register(NewUser());
        var result = await Auth().Register(NewUser());

        Assert.IsType<BadRequestObjectResult>(result.Result);
    }

    [Fact]
    public async Task Login_RejectsWrongPassword()
    {
        await Auth().Register(NewUser());
        var result = await Auth().Login(new LoginRequest { Email = "test@mail.com", Password = "yanlis1" });

        Assert.IsType<UnauthorizedObjectResult>(result.Result);
    }

    [Fact]
    public async Task Reservation_DecreasesSeats()
    {
        var (trip, passenger) = Seed();
        var result = await Reservations(passenger.Id).CreateReservation(new CreateReservationDto { TripId = trip.Id, SeatsBooked = 1 });

        Assert.IsType<CreatedAtActionResult>(result.Result);
        Assert.Equal(1, SeatsLeft(trip.Id));
    }

    [Fact]
    public async Task Reservation_RejectsTooManySeats()
    {
        var (trip, passenger) = Seed();
        var result = await Reservations(passenger.Id).CreateReservation(new CreateReservationDto { TripId = trip.Id, SeatsBooked = 3 });

        Assert.IsType<BadRequestObjectResult>(result.Result);
        Assert.Equal(2, SeatsLeft(trip.Id));
    }

    [Fact]
    public async Task Reservation_RejectsOwnTrip()
    {
        var (trip, _) = Seed();
        var result = await Reservations(trip.DriverId).CreateReservation(new CreateReservationDto { TripId = trip.Id, SeatsBooked = 1 });

        Assert.IsType<BadRequestObjectResult>(result.Result);
    }

    [Fact]
    public async Task Reservation_RejectsPastTrip()
    {
        var (trip, passenger) = Seed(-1);
        var result = await Reservations(passenger.Id).CreateReservation(new CreateReservationDto { TripId = trip.Id, SeatsBooked = 1 });

        Assert.IsType<BadRequestObjectResult>(result.Result);
    }
}
