# WorkSphere

### An Intelligent Employee Service Management Platform

WorkSphere is an enterprise-level employee service management platform for IT support issues,
HR requests and workplace services. This repository contains the ASP.NET Core 8 Web API.

## Technology

- C# and ASP.NET Core Web API
- Entity Framework Core 8
- MySQL 8
- ASP.NET Core Identity
- JWT authentication and refresh tokens
- Swagger/OpenAPI
- .NET 8 hosted background SLA worker

## Existing API areas

- Authentication and registration
- Employee, IT Support and HR workflows
- Ticket status, assignment, comments and history
- Departments, categories and users
- SLA policies and dashboards
- Notifications and attachments
- Asset management
- Health and database checks

## Local setup

Requirements:

- .NET 8 SDK
- MySQL 8
- Existing WorkSphere database and migrations

Store secrets with User Secrets or environment variables:

```bash
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;Port=3306;Database=...;User=...;Password=...;" --project ResolveX.API
dotnet user-secrets set "JwtSettings:SecretKey" "<32+ character signing key>" --project ResolveX.API
dotnet user-secrets set "SeedAdmin:Email" "admin@company.com" --project ResolveX.API
dotnet user-secrets set "SeedAdmin:Password" "<strong password>" --project ResolveX.API
dotnet user-secrets set "SeedAdmin:FullName" "System Administrator" --project ResolveX.API
```

Apply existing migrations and start the API:

```bash
dotnet ef database update --project ResolveX.Infrastructure --startup-project ResolveX.API
dotnet run --project ResolveX.API --launch-profile http
```

- API: `http://localhost:5180`
- Swagger: `http://localhost:5180/swagger`
- Health: `http://localhost:5180/api/health`
- Database: `http://localhost:5180/api/health/database`

The development CORS origin is `http://localhost:4200`.

## Testing

```bash
dotnet test ResolveX.Tests/ResolveX.Tests.csproj
```

Internal project names and namespaces remain `ResolveX.*` where they are established application identifiers.

## Development status

- Completed: authentication, registration, JWT authorization, departments, categories, tickets, comments,
  history, ticket actions, dashboards, SLA, notifications and health endpoints
- Pending: frontend forgot-password implementation has no matching backend password-reset endpoint yet
- Pending: AI assistant HTTP endpoint is not implemented

## Repository structure

The WorkSphere frontend is included in this repository:

- `ResolveX-Frontend/` - Angular application
- `ResolveX.API/`, `ResolveX.Application/`, `ResolveX.Core/`, `ResolveX.Infrastructure/`, `ResolveX.Tests/` - ASP.NET Core backend

Run the frontend and backend separately for local development:

```bash
cd ResolveX-Frontend
npm install
npm start
```

```bash
dotnet run --project ResolveX.API --launch-profile http
```
