using backend.Models;
using Microsoft.EntityFrameworkCore;

namespace backend.Data;

public class AppDbContext : AppDbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) {}

    public DbSet<User> Users => Set<User>();
    public DbSet<Trip> Trips => Set<Trip>();
    public DbSet<Reservation> Reservations => Set<Reservation>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>()
        .HasIndex(u => u.Email)
        .IsUnique();

        modelBuilder.Entity<Trip>()
        .HasOne(t => t.Driver)
        .WithMany(u => u.DrivenTrips)
        .HasForeignKey(t => t.DrivenId)
        .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Reservation>()
        .HasOne(r => r.Trip)
        .WithMany(t => t.Reservations)
        .HasForeignKey(r => r.TripId)
        .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Reservation>()
        .HasOne(r => r.Passenger)
        .WithMany(u => u.Reservations)
        .HasForeignKey(r => r.PassengerId)
        .OnDelete(DeleteBehavior.Restrict);
    }
}