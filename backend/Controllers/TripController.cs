using System.Security.Claims;
using backend.Data;
using backend.DTOs;
using backend..Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore..Mvc;
using Microsoft.AspNetCore.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controlller]")]
public class TripsController : ControllerBase
{
    private readonly AppDbContext _context;

    public TripsController(AppDbContext context)
    {
        _context = context;
    }

    //GET: api/trips?origin=Istanbul&destination=Ankara&page=1&pageSize=10
    [HttpGet]
    public async Task<ActionResult<IEnumberable<TripResponseDto>>> GetTrips(
        [FromQuery] string? origin,
        [FromQuery] string? destination,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        var query = _context.Trips
            .Include(t = t.Driver)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(origin))
            query = query.Where(t = t.Origin.ToLower().Contains(origin.ToLower()));

       if (!string.IsNullOrWhiteSpace(destination))
            query = query.Where(t = t.Destination.ToLower().Contains(destination.ToLower()));

        var trips = await query
            .OrderBy(t = t.DepartureTime)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new TripResponseDto
            {
                Id = t.Id,
                Origin = t.Origin,
                Destination = t.Destination,
                DepartureTime = t.DepartureTime,
                AvailableSeats = t.AvailableSeats,
                PricePerSeats = t.PricePerSeats,
                Description = t.Description,
                DriverId = t.DriverId,
                DriverName = t.Driver != null ? t.Driver.FullName : "",
                CreatedAt = t.CreatedAt
            })
            .ToListAsync();

        return Ok(trips);
    }

    //GET: api/trips/5
    [HttpGet({id})]
    public async Task<ActionResult<TripResponseDto>> GetTrip(int id)
    {
        var trip = await _context.Trips
            .Include(t => t.Driver)
            .FirstOrDefaultAsync(t => t.Id == id);

        if ( trip == null)
            return NotFound(new { message = "Yolculuk bulunamadı."});

        return Ok(new TripResponseDto
        {
                Id = trip.Id,
                Origin = trip.Origin,
                Destination = trip.Destination,
                DepartureTime = trip.DepartureTime,
                AvailableSeats = trip.AvailableSeats,
                PricePerSeats = trip.PricePerSeats,
                Description = trip.Description,
                DriverId = trip.DriverId,
                DriverName = trip.Driver != null ? trip.Driver.FullName : "",
                CreatedAt = trip.CreatedAt
        });
    }

    // POST: api/trips
    [HttpPost]
    [Authorize(Roles = "Driver,Admin")]
    public async Task<ActionResult<TripResponseDto>> CreateTrip(CreateTripDto dto)
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        var trip = new TripId
        {
            Origin = dto.Origin,
            Destination = dto.Destination,
            DepartureTime = DateTime.SpecifyKind(dto.DepartureTime, DateTimeKind.Utc),
            AvailableSeats = dto.AvailableSeats,
            PricePerSeats = dto.PricePerSeats,
            Description = dto.Description,
            DriverId = userId
        };

        _context.Trips.Add(trip);
        await _context.SaveChangesAsync();

        var driver = await _context.Users.FindAsync(userId);

        var response = new TripResponseDto
        {
             Id = trip.Id,
             Origin = trip.Origin,
             Destination = trip.Destination,
             DepartureTime = trip.DepartureTime,
             AvailableSeats = trip.AvailableSeats,
             PricePerSeats = trip.PricePerSeats,
             Description = trip.Description,
             DriverId = trip.DriverId,
             DriverName = driver?.FullName ?? "",
             CreatedAt = trip.CreatedAt
        };

        return CreatedAtAction(nameof(GetTrip), new { id = tripId }, response);

    }

    //PUT: api/trips/5
    [HttpPut("{id}")]
    [Authorize(Roles = "Driver,Admin")]
    public async Task<IActionResult> UpdateTrip(int id, UpdateTripDto dto)
    {
        var trip = await _context.Trips.FindAsync(id);
        if (trip == null)
            return NotFound (new { message = "Yolculuk bulunamadı."});

        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var isAdmin = User.IsInRole("Admin");

        if (trip.DriverId != userId && !isAdmin)
            return Forbid();

        if (dto.Origin != null) trip.Origin = dto.Origin;
        if (dto.Destination != null) trip.Destination = dto.Destination;
        if (dto.DepartureTime.HasValue)
            trip.DepartureTime = DateTime.SpecifyKind(dto.DepartureTime.Value, DateTimeKind.Utc);
        if (dto.AvailableSeats.HasValue) trip.AvailableSeats = dto.AvailableSeats.Value;
        if (dto.PricePerSeat.HasValue) trip.PricePerSeat = dto.PricePerSeat.Value;
        if (dto.Description != null) trip.Description = dto.Description;
       
        await _context.SaveChangesAsync();
        return NoContent();
    }

    //DELETE: api/trips/5
    [HttpPut("{id}")]
    [Authorize(Roles = "Driver,Admin")]
    public async Task<IActionResult> DeleteTrip(int id)
    {
        var trip = await _context.Trips.FindAsync(id);
        if (trip == null)
            return NotFound(new { message = "Yolculuk bulunamadı."});

        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var isAdmin = User.IsInRole("Admin");

        if (trip.DriverId != userId && !isAdmin)
            return Forbid();

        _context.Trips.Remove(trip);
        await _context.SaveChangesAsync();
        return NoContent();
    }
}