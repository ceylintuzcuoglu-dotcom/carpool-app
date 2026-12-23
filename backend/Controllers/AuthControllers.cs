using System.Security.Claims;
using backend.Data;
using backend.DTOs;
using backend.Models;
using backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly TokenService _tokenService;

    public AuthController(AppDbContext db, TokenService tokenService)
    {
        _db = db;
        _tokenService = tokenService;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(RegisterRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();

        if (await _db.Users.AnyAsync(u => u.Email == email))
        {
            return BadRequest(new { message = "Bu e-posta adresi zaten kayıtlı." });
        }

        // Sadece Driver veya Passenger rolüne izin ver
        var role = request.Role == "Driver" ? "Driver" : "Passenger";

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = role,
            CreatedAt = DateTime.UtcNow
        };

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        var token = _tokenService.CreateToken(user);

        return Ok(new AuthResponse
        {
            Token = token,
            UserId = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role
        });
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Email == email);

        if (user is null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            return Unauthorized(new { message = "E-posta veya şifre hatalı." });
        }

        var token = _tokenService.CreateToken(user);

        return Ok(new AuthResponse
        {
            Token = token,
            UserId = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role
        });
    }

    [HttpPost("switch-role")]
    [Authorize]
    public async Task<ActionResult<AuthResponse>> SwitchRole()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var user = await _db.Users.FindAsync(userId);

        if (user is null)
            return NotFound(new { message = "Kullanıcı bulunamadı." });

        // Admin ise rolünü değiştirme, Driver <-> Passenger arası geçiş yap
        if (user.Role == "Passenger")
            user.Role = "Driver";
        else if (user.Role == "Driver")
            user.Role = "Passenger";

        await _db.SaveChangesAsync();

        // Yeni rolü içeren güncel JWT token'ı üret
        var newToken = _tokenService.CreateToken(user);

        return Ok(new AuthResponse
        {
            Token = newToken,
            UserId = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role
        });
    }

    [HttpPut("role")]
    [Authorize]
    public async Task<ActionResult<AuthResponse>> ChangeRole([FromBody] ChangeRoleDto dto)
    {
        if (dto.Role != "Driver" && dto.Role != "Passenger")
            return BadRequest(new { message = "Rol sadece 'Driver' veya 'Passenger' olabilir." });

        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var user = await _db.Users.FindAsync(userId);
        if (user is null)
            return NotFound(new { message = "Kullanıcı bulunamadı." });

        user.Role = dto.Role;
        await _db.SaveChangesAsync();

        var newToken = _tokenService.CreateToken(user);

        return Ok(new AuthResponse
        {
            Token = newToken,
            UserId = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Role = user.Role
        });
    }
}