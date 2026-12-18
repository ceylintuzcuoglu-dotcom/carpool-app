using System.ComponentModel.DataAnnotations;

namespace backend.Models;

public class Reservation
{
    public int Id { get; set; }

    [Range(1, 10)]
    public int SeatsBooked { get; set; } = 1;

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Pending";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public int TripId { get; set; }
    public Trip? Trip { get; set; }

    public int PassengerId { get; set; }
    public User? Passenger { get; set; }
}
