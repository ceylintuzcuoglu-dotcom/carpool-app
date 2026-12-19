using System.ComponentModel.DataAnnotations;

namespace backend.DTOs;

public class CreateReservationDto
{
    [Required]
    public int TripId { get; set; }

    [Range(1, 10)]
    public int SeatsBooked { get; set; } = 1;
}

public class UpdateReservationStatusDto
{
    [Required]
    public string Status { get; set; } = string.Empty; // "Confirmed" veya "Cancelled"
}

public class ReservationResponseDto
{
    public int Id { get; set; }
    public int TripId { get; set; }
    public string Origin { get; set; } = string.Empty;
    public string Destination { get; set; } = string.Empty;
    public DateTime DepartureTime { get; set; }
    public int SeatsBooked { get; set; }
    public decimal TotalPrice { get; set; }
    public string Status { get; set; } = string.Empty;
    public int PassengerId { get; set; }
    public string PassengerName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}