using System.Security.Claims;
using backend.Data;
using backend.DTOs;
using backend.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ReservationsController : ControllerBase
{
    private readonly AppDbContext _context;

    public ReservationsController(AppDbContext context)
    {
        _context = context;
    }

    // POST: api/reservations
    [HttpPost]
    [Authorize(Roles = "Passenger,Admin")]
    public async Task<ActionResult<ReservationResponseDto>> CreateReservation(CreateReservationDto dto)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var trip = await _context.Trips.FindAsync(dto.TripId);
        if (trip == null)
            return NotFound(new { message = "Yolculuk bulunamadı." });

        if (trip.DepartureTime <= DateTime.UtcNow)
            return BadRequest(new { message = "Bu yolculuğun kalkış zamanı geçmiş." });

        if (trip.DriverId == userId)
            return BadRequest(new { message = "Kendi açtığınız yolculuğa rezervasyon yapamazsınız." });

        if (trip.AvailableSeats < dto.SeatsBooked)
            return BadRequest(new { message = $"Yeterli boş koltuk yok. Kalan koltuk: {trip.AvailableSeats}" });

        // Koltukları tek adımda düş: yeterli koltuk yoksa hiçbir satır güncellenmez
        await using var transaction = await _context.Database.BeginTransactionAsync();

        var updated = await _context.Trips
            .Where(t => t.Id == dto.TripId && t.AvailableSeats >= dto.SeatsBooked)
            .ExecuteUpdateAsync(s => s.SetProperty(
                t => t.AvailableSeats, t => t.AvailableSeats - dto.SeatsBooked));

        if (updated == 0)
            return BadRequest(new { message = "Yeterli boş koltuk kalmadı." });

        var reservation = new Reservation
        {
            TripId = dto.TripId,
            PassengerId = userId,
            SeatsBooked = dto.SeatsBooked,
            Status = "Pending"
        };

        _context.Reservations.Add(reservation);
        await _context.SaveChangesAsync();
        await transaction.CommitAsync();

        var passenger = await _context.Users.FindAsync(userId);

        var response = new ReservationResponseDto
        {
            Id = reservation.Id,
            TripId = trip.Id,
            Origin = trip.Origin,
            Destination = trip.Destination,
            DepartureTime = trip.DepartureTime,
            SeatsBooked = reservation.SeatsBooked,
            TotalPrice = reservation.SeatsBooked * trip.PricePerSeat,
            Status = reservation.Status,
            PassengerId = reservation.PassengerId,
            PassengerName = passenger?.FullName ?? "",
            CreatedAt = reservation.CreatedAt
        };

        return CreatedAtAction(nameof(GetMyReservations), new { id = reservation.Id }, response);
    }

    // GET: api/reservations/my
    [HttpGet("my")]
    public async Task<ActionResult<IEnumerable<ReservationResponseDto>>> GetMyReservations()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var reservations = await _context.Reservations
            .Include(r => r.Trip)
            .Include(r => r.Passenger)
            .Where(r => r.PassengerId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReservationResponseDto
            {
                Id = r.Id,
                TripId = r.TripId,
                Origin = r.Trip != null ? r.Trip.Origin : "",
                Destination = r.Trip != null ? r.Trip.Destination : "",
                DepartureTime = r.Trip != null ? r.Trip.DepartureTime : DateTime.MinValue,
                SeatsBooked = r.SeatsBooked,
                TotalPrice = r.Trip != null ? r.SeatsBooked * r.Trip.PricePerSeat : 0,
                Status = r.Status,
                PassengerId = r.PassengerId,
                PassengerName = r.Passenger != null ? r.Passenger.FullName : "",
                CreatedAt = r.CreatedAt
            })
            .ToListAsync();

        return Ok(reservations);
    }

    // GET: api/reservations/incoming
    [HttpGet("incoming")]
    [Authorize(Roles = "Driver,Admin")]
    public async Task<ActionResult<IEnumerable<ReservationResponseDto>>> GetIncomingReservations()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var isAdmin = User.IsInRole("Admin");

        var query = _context.Reservations
            .Include(r => r.Trip)
            .Include(r => r.Passenger)
            .AsQueryable();

        if (!isAdmin)
            query = query.Where(r => r.Trip != null && r.Trip.DriverId == userId);

        var reservations = await query
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReservationResponseDto
            {
                Id = r.Id,
                TripId = r.TripId,
                Origin = r.Trip != null ? r.Trip.Origin : "",
                Destination = r.Trip != null ? r.Trip.Destination : "",
                DepartureTime = r.Trip != null ? r.Trip.DepartureTime : DateTime.MinValue,
                SeatsBooked = r.SeatsBooked,
                TotalPrice = r.Trip != null ? r.SeatsBooked * r.Trip.PricePerSeat : 0,
                Status = r.Status,
                PassengerId = r.PassengerId,
                PassengerName = r.Passenger != null ? r.Passenger.FullName : "",
                CreatedAt = r.CreatedAt
            })
            .ToListAsync();

        return Ok(reservations);
    }

    // GET: api/reservations/trip/5
    [HttpGet("trip/{tripId}")]
    [Authorize(Roles = "Driver,Admin")]
    public async Task<ActionResult<IEnumerable<ReservationResponseDto>>> GetTripReservations(int tripId)
    {
        var trip = await _context.Trips.FindAsync(tripId);
        if (trip == null)
            return NotFound(new { message = "Yolculuk bulunamadı." });

        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var isAdmin = User.IsInRole("Admin");

        if (trip.DriverId != userId && !isAdmin)
            return Forbid();

        var reservations = await _context.Reservations
            .Include(r => r.Trip)
            .Include(r => r.Passenger)
            .Where(r => r.TripId == tripId)
            .OrderByDescending(r => r.CreatedAt)
            .Select(r => new ReservationResponseDto
            {
                Id = r.Id,
                TripId = r.TripId,
                Origin = r.Trip != null ? r.Trip.Origin : "",
                Destination = r.Trip != null ? r.Trip.Destination : "",
                DepartureTime = r.Trip != null ? r.Trip.DepartureTime : DateTime.MinValue,
                SeatsBooked = r.SeatsBooked,
                TotalPrice = r.Trip != null ? r.SeatsBooked * r.Trip.PricePerSeat : 0,
                Status = r.Status,
                PassengerId = r.PassengerId,
                PassengerName = r.Passenger != null ? r.Passenger.FullName : "",
                CreatedAt = r.CreatedAt
            })
            .ToListAsync();

        return Ok(reservations);
    }

    // PUT: api/reservations/5/status
    [HttpPut("{id}/status")]
    [Authorize(Roles = "Driver,Admin")]
    public async Task<IActionResult> UpdateStatus(int id, UpdateReservationStatusDto dto)
    {
        if (dto.Status != "Confirmed" && dto.Status != "Cancelled")
            return BadRequest(new { message = "Durum sadece 'Confirmed' veya 'Cancelled' olabilir." });

        var reservation = await _context.Reservations
            .Include(r => r.Trip)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (reservation == null || reservation.Trip == null)
            return NotFound(new { message = "Rezervasyon bulunamadı." });

        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var isAdmin = User.IsInRole("Admin");

        if (reservation.Trip.DriverId != userId && !isAdmin)
            return Forbid();

        // İptal ediliyorsa ve daha önce iptal edilmemişse koltukları iade et
        if (dto.Status == "Cancelled" && reservation.Status != "Cancelled")
        {
            reservation.Trip.AvailableSeats += reservation.SeatsBooked;
        }
        // İptalden tekrar onaya alınıyorsa koltuk kontrolü yap
        else if (dto.Status == "Confirmed" && reservation.Status == "Cancelled")
        {
            if (reservation.Trip.AvailableSeats < reservation.SeatsBooked)
                return BadRequest(new { message = "Yeniden onaylamak için yeterli boş koltuk yok." });
            reservation.Trip.AvailableSeats -= reservation.SeatsBooked;
        }

        reservation.Status = dto.Status;
        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/reservations/5
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteReservation(int id)
    {
        var reservation = await _context.Reservations
            .Include(r => r.Trip)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (reservation == null)
            return NotFound(new { message = "Rezervasyon bulunamadı." });

        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var isAdmin = User.IsInRole("Admin");

        if (reservation.PassengerId != userId && !isAdmin)
            return Forbid();

        if (reservation.Status != "Cancelled" && reservation.Trip != null)
        {
            reservation.Trip.AvailableSeats += reservation.SeatsBooked;
        }

        _context.Reservations.Remove(reservation);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}