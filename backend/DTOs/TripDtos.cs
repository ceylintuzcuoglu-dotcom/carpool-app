using System.ComponentModel.DataAnnotations;

namespace backend.DTOs;

public class CreateTripDto
{
    [Required, MaxLength(100)]
    public string Origin { get; set; } = string.Empty;

    [Required, MaxLength(100)]
    public string Destination { get; set; } = string.Empty;

    [Required]
    public DateTime DepartureTime { get; set; }

    [Range(1, 10)]
    public int AvailableSeats { get; set; }

    [Range(0, 100000)]
    public decimal PricePerSeat { get; set; }

    [MaxLength(500)]
    public string? Description { get; set; }
}

public class UpdateTripDto
{
    [MaxLength(100)]
    public string? Origin { get; set; }

    [MaxLength(100)]
    public string? Destination { get; set; }

    public DateTime? DepartureTime { get; set; }

    [Range(0, 10)]
    public int? AvailableSeats { get; set; }

    [Range(0, 100000)]
    public decimal? PricePerSeat { get; set; }

    [MaxLength(500)]
    public string? Description { get; set; }
}

public class TripResponseDto
{
    public int Id { get; set; }
    public string Origin { get; set; } = string.Empty;
    public string Destination { get; set; } = string.Empty;
    public DateTime DepartureTime { get; set; }
    public int AvailableSeats { get; set; }
    public decimal PricePerSeat { get; set; }
    public string? Description { get; set; }
    public int DriverId { get; set; }
    public string DriverName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}