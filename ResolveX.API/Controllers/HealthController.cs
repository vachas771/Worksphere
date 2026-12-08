using Microsoft.AspNetCore.Mvc;

namespace ResolveX.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    /// <summary>
    /// Simple endpoint to confirm the API is running.
    /// </summary>
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult Get()
    {
        return Ok(new
        {
            status = "Healthy",
            service = "ResolveX API",
            timestampUtc = DateTime.UtcNow
        });
    }
}