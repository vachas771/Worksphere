using Microsoft.AspNetCore.Mvc;
using ResolveX.Infrastructure.Data;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    // Constructor injection: ASP.NET Core creates the DbContext and passes it in.
    public HealthController(ApplicationDbContext context)
    {
        _context = context;
    }

    /// <summary>
    /// Confirms the API is running.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult Get()
    {
        return Ok(new
        {
            status = "Healthy",
            service = "WorkSphere API",
            timestampUtc = DateTime.UtcNow
        });
    }

    /// <summary>
    /// Confirms the API can connect to MySQL.
    /// </summary>
    [HttpGet("database")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> CheckDatabase()
    {
        var canConnect = await _context.Database.CanConnectAsync();

        if (!canConnect)
        {
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                status = "Unhealthy",
                database = "MySQL connection failed"
            });
        }

        return Ok(new
        {
            status = "Healthy",
            database = "MySQL connection successful"
        });
    }
}