# WorkSphere

### An Intelligent Employee Service Management Platform

Employee IT Support and Workplace Issue Management System: ASP.NET Core 8 Web API with
Entity Framework Core 8, MySQL, ASP.NET Core Identity and JWT.

## Structure

| Project | Responsibility |
|---|---|
| `ResolveX.API` | Controllers, middleware, JWT setup, background worker, `Program.cs` |
| `ResolveX.Application` | Services (business rules), DTOs, interfaces |
| `ResolveX.Core` | Entities, enums, rules, repository interfaces (no dependencies on other projects) |
| `ResolveX.Infrastructure` | EF Core, repositories, Identity, file storage, migrations |
| `ResolveX.Tests` | Unit tests |

Dependencies point inwards: API -> Application -> Core, Infrastructure -> Application + Core.

## Run it

Requirements: .NET 8 SDK, MySQL 8, `dotnet-ef` (`dotnet tool install --global dotnet-ef --version 8.0.11`).

1. Create the database and a user in MySQL (`resolvex_db`, `resolvex_user`).
2. Store the secrets (never commit them):
   ```
   dotnet user-secrets init --project ResolveX.API
   dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;Port=3306;Database=resolvex_db;User=resolvex_user;Password=...;" --project ResolveX.API
   dotnet user-secrets set "JwtSettings:SecretKey" "<random string, 32+ characters>" --project ResolveX.API
   dotnet user-secrets set "SeedAdmin:Email" "admin@company.com" --project ResolveX.API
   dotnet user-secrets set "SeedAdmin:Password" "<strong password>" --project ResolveX.API
   dotnet user-secrets set "SeedAdmin:FullName" "System Administrator" --project ResolveX.API
   ```
3. Create the tables:
   ```
   dotnet ef database update --project ResolveX.Infrastructure --startup-project ResolveX.API
   ```
4. Start the API: `dotnet run --project ResolveX.API`
5. Swagger: `http://localhost:5180/swagger`

In production use environment variables instead of user secrets
(`ConnectionStrings__DefaultConnection`, `JwtSettings__SecretKey`, ...), an absolute
`FileStorage__RootPath`, and HTTPS.

## Test it

`dotnet test` runs the unit tests. See `docs/API-Reference.md` for every endpoint and the Postman guide.

## WorkSphere local integration

- Frontend development origin: `http://localhost:4200`
- Backend HTTP origin: `http://localhost:5180`
- Swagger: `http://localhost:5180/swagger`
- Health: `GET /api/health`
- Database health: `GET /api/health/database`

The Angular development environment sends authentication requests to `/api/auth/*` on port 5180.
JWT access tokens are attached by the Angular interceptor.
Active departments are available for registration.
The backend remains responsible for authentication, authorization and role enforcement.