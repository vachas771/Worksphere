# WorkSphere

### An Intelligent Employee Service Management Platform

Employee IT support and workplace issue management for a company of about 500 people.
Employees raise tickets, IT Support and HR resolve them, and administrators manage people, categories, SLAs and reports.

> Angular 21 (standalone components, signals) · TypeScript · Bootstrap 5 + SCSS · RxJS · Chart.js · Jasmine/Karma

<!-- Add 3 or 4 screenshots here: employee dashboard, ticket details, admin reports, dark mode, mobile menu -->

## Features by role

| Role | What they can do |
|---|---|
| **Employee** | Create tickets (dependent dropdowns, file attachments), track status, comment, reopen within 7 days, rate resolutions, search the knowledge base, ask the AI assistant |
| **IT Support** | Dashboard with SLA alerts, ticket queue, assignment, status workflow, internal notes, resolution history |
| **HR / Administration** | Requests by type, approve or reject with a reason, assignment and status, ID cards, maintenance, furniture, AC |
| **Super Admin** | Users and roles, departments, categories, SLA settings, cross-team ticket overview, analytics with CSV export |

Everyone gets role-based routing, notifications, dark mode, and a layout that works from 320 px phones to desktops.

## Run it

```bash
npm install
ng serve          # http://localhost:4200
ng test           # Karma + Jasmine
ng build          # production build with size budgets
```

Development authentication and core ticket workflows use the ASP.NET Core API.
Some dashboards and admin configuration screens still use existing mock stores until their backend HTTP adapters are completed.
The assistant remains mock until a real assistant endpoint is implemented.

## Architecture

- **Feature folders** (`features/employee`, `support`, `hr`, `admin`, `analytics`, `chatbot`), each lazy-loaded behind its own route guard.
- **Pure functions hold the business rules** (`shared/utils/*-rules.ts`, `sla.ts`, `*-query.ts`). They have no Angular dependency and are tested in isolation.
- **API contracts**: abstract classes (`AuthApi`, `AssistantApi`) with mock and HTTP implementations, switched per domain in `environment.apiModes`.
- **State**: services with signals and RxJS. NgRx concepts (actions, reducer, selectors, effects) appear in the assistant's `scan`-based store without the library.
- **Errors**: one `ApiError` type maps .NET `ProblemDetails`, and server internals are never shown to users.

## Security notes

- Route guards (`canMatch` + `canActivate`) improve UX. **The API must enforce roles on every request.**
- `returnUrl` is validated against open-redirect attacks. The JWT is only sent to our own API.
- User text is always rendered escaped. API responses are type-checked before use.
- No secrets in the bundle. The Copilot Studio Direct Line secret belongs on the server.

## Accessibility

Keyboard-operable everywhere, skip link, labelled forms with linked errors, live regions for status changes, spoken page changes,
focus trap and inert background for the mobile menu, native dialog, text alternatives for every chart, reduced-motion and dark-mode support.

## Testing

About 900 tests: pure rules, services, components, directives, guards, interceptors (`HttpTestingController`), and the real route table.

## Syllabus map (HCL .NET Fullstack)

| Topic | Where |
|---|---|
| Components, `@Input`/`@Output`, signals | `shared/components/*` |
| Reactive Forms, `FormArray`, custom validators | `features/auth`, `admin/departments`, `admin/settings`, `shared/validators` |
| Routing, lazy loading, guards | `app.routes.ts`, `core/guards` |
| HttpClient, interceptors, HTTP testing | `core/api`, `core/interceptors` |
| RxJS operators | `switchMap`, `combineLatest`, `debounceTime`, `scan`, `catchError` across services and lists |
| Directives, pipes | `shared/directives`, `shared/pipes` |
| Lifecycle hooks | `ChartCard` (all three), `TicketDetails`, `StatusOverview` |
| Chart.js | `features/analytics/reports` |
| Bootstrap 5 + SCSS | `styles.scss`, `styles/_tokens.scss`, `_mixins.scss` |
| Testing | every folder (`*.spec.ts`) |

## Roadmap

- Backend (ASP.NET Core): build against `docs/API-CONTRACT.md`, then migrate each domain (recipe in the contract notes).
- `GET /auth/me` on startup, refresh tokens, and server-side aggregation for reports.
- Self-host fonts, trim unused Bootstrap partials, `@defer` for the heaviest widgets.
- Real notifications (SignalR) and email.

## Running against the backend
```bash
dotnet run --project ../ResolveX-Backend/ResolveX.API --launch-profile http
npm start
```

- Frontend: `http://localhost:4200`
- Backend: `http://localhost:5180`
- Swagger: `http://localhost:5180/swagger`
- MySQL health: `http://localhost:5180/api/health/database`

## Verification status

- Angular production build: passed
- Angular unit suite: 832 tests passed
- Backend unit suite: 137 tests passed
- Backend startup: passed
- Swagger: passed
- MySQL connection: passed
- CORS: passed
- Protected API authorization: passed