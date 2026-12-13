# Deployment Checklist

## Configuration (environment variables, double underscore for nesting)

| Setting | Notes |
|---|---|
| `ASPNETCORE_ENVIRONMENT=Production` | Turns off Swagger, enables HSTS |
| `ConnectionStrings__DefaultConnection` | Dedicated MySQL user with rights on the `resolvex_db` schema only |
| `JwtSettings__SecretKey` | Random, 32+ characters, unique per environment. Changing it logs everyone out |
| `JwtSettings__ExpiryMinutes` | About 15 in production (refresh tokens keep users signed in) |
| `JwtSettings__RefreshTokenDays` | 7 by default |
| `Cors__AllowedOrigins__0` | The exact frontend origin, e.g. `https://helpdesk.company.com`. No `*`. The app refuses to start without it |
| `FileStorage__RootPath` | Absolute path outside the application folder; back it up together with the database |
| `SeedAdmin__Email`, `SeedAdmin__Password` | Only needed for the first start; remove them afterwards |
| `RateLimiting__AuthRequestsPerMinute` | Raise if many users share one IP address |
| `Sla__Enabled` | `true` on exactly **one** API instance (the worker would otherwise notify twice) |

## Before go-live

- [ ] HTTPS everywhere (certificate on the reverse proxy or Kestrel); HTTP redirects to HTTPS
- [ ] Reverse proxy forwards the real client address (otherwise rate limits see only the proxy)
- [ ] `dotnet ef database update` run against the production database (or a generated SQL script reviewed and applied)
- [ ] First Super Admin created, password changed from the seed value, seed variables removed
- [ ] Departments, categories and SLA policies reviewed
- [ ] Database backups scheduled and a restore tested; `uploads` folder backed up
- [ ] Logging: `Microsoft.EntityFrameworkCore.Database.Command` stays at `Warning`; logs kept somewhere searchable
      (the `traceId` in an error response finds the matching log entry)
- [ ] `/api/health` and `/api/health/database` monitored
- [ ] Run the full test pass: `dotnet test`, then the Postman walk-through in the API reference
- [ ] Antivirus scanning of uploads considered (not built in)