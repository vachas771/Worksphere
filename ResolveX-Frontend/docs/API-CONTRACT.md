# ResolveX API contract (v1)

The Angular frontend defines what it needs. The ASP.NET Core API implements it.
Status: **Ready** = the frontend already has an HTTP client for it. **Planned** = the frontend still uses mock
data and will get an HTTP client when the endpoint exists.

## Conventions

| Topic | Rule |
|---|---|
| Base URL | `http://localhost:5000/api` in development, `/api` in production |
| Format | JSON, **camelCase** property names (the System.Text.Json default). Dates are ISO 8601 UTC strings |
| Auth | `Authorization: Bearer <jwt>` on every call except login, register, forgot-password and reset-password |
| JWT claims | `sub` (user id), `role` (`employee`, `support`, `hr`, `admin`), `exp` |
| JWT lifetime | 60 minutes or less. An expired or invalid token returns **401** |
| Errors | RFC 9457 `ProblemDetails` (below). 5xx responses must NOT contain exception text |
| Pagination | Query `page` (1-based) and `pageSize` (max 100). Response is `{ items, total, page, pageSize, totalPages }` |
| Ids | Users and categories are numbers. Tickets are strings such as `TKT-1042` |
| CORS | Allow origin `http://localhost:4200`, headers `Authorization, Content-Type`, methods `GET, POST, PUT, PATCH, DELETE`. Never `AllowAnyOrigin` together with credentials |

### Status codes

| Code | Meaning | Frontend behaviour |
|---|---|---|
| 200 / 201 / 202 / 204 | Success | Normal |
| 400 | Validation failed. Include `errors` per field | Field errors shown on the form |
| 401 | Missing, invalid or expired token | Session cleared, redirected to sign in |
| 403 | Authenticated but not allowed (wrong role, rule broken) | Page shows `detail` |
| 404 | Not found, **or not yours** (do not reveal existence) | "We could not find..." |
| 409 | Conflict (duplicate email, already decided) | Page shows `detail` |
| 429 | Rate limited | "Too many attempts..." |
| 5xx | Server fault | Generic message plus `traceId` |

### ProblemDetails

```json
{
  "type": "about:blank",
  "title": "One or more validation errors occurred.",
  "status": 400,
  "detail": "Please correct the highlighted fields.",
  "traceId": "00-4bf92f3577b34da6a3ce929d0e0e4736-00",
  "errors": { "email": ["This email domain is not allowed."] }
}
```

`detail` on 4xx is shown to users: write it for people. `errors` is optional.

## Security requirements (the server is the security boundary)

1. **Every endpoint re-checks the role and the rules** the frontend shows (who may assign, approve, reopen,
   change settings). The browser can be edited, so hiding a button protects nothing.
2. Filter by ownership on the server: an employee only ever receives their own tickets.
3. Hash passwords with ASP.NET Core Identity (PBKDF2) or BCrypt. Never log passwords or tokens.
4. Login: identical response for "unknown email" and "wrong password". Rate limit login, register, forgot-password and reset-password.
5. Forgot-password answers **202**, whether or not the email exists. A mail configuration failure returns a generic server error before looking up the submitted email.
6. Internal notes (`internal: true`) are **never** returned to employees.
7. The Copilot Studio **Direct Line secret lives only on the server**. The browser never sees it.
8. Use HTTPS in production. Set `Cache-Control: no-store` on auth responses.
9. Validate everything again: lengths, file types and sizes (check content, not only the extension).

## Auth (Ready)

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/auth/login` | `{ "email", "password" }` | 200 `AuthSession` | 400, 401 wrong credentials, 403 deactivated account, 429 |
| POST | `/auth/register` | `{ "fullName", "email", "password", "departmentId" }` | 201 `User` (role always `employee`) | 400, 409 email in use |
| POST | `/auth/forgot-password` | `{ "email" }` | 202, empty body | 400, 429, 5xx if mail is not configured |
| POST | `/auth/reset-password` | `{ "email", "token", "newPassword" }` | 204, empty body | 400, 429 |

Reset links use ASP.NET Core Identity tokens that expire after one hour. A successful reset revokes the user's refresh-token sessions.

```json
// AuthSession
{ "token": "eyJ...", "user": { "id": 4, "fullName": "Neha Verma", "email": "admin@resolvex.dev",
  "role": "admin", "departmentId": 7, "department": "Administration", "active": true } }
```

Password rules (validated on the server too): at least 8 characters with upper case, lower case, a digit and a symbol.

## Assistant (Ready)

| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | `/assistant/messages` | `{ "text": "..." }` (1 to 500 characters) | 200 `AssistantReply` | 400, 401, 429, 502 |

```json
{ "text": "To connect to the VPN: ...", "suggestions": ["The Wi-Fi keeps disconnecting"],
  "action": { "label": "Create a ticket", "route": "/employee/create-ticket" } }
```

`action.route` must be an internal app route. The frontend drops anything else.

## Ticket assignment (implemented)

Ticket details load assignment options from `GET /tickets/{id}/assignable-staff` and submit assignments to
`POST /tickets/{id}/assign` with `{ "assigneeUserId": "<user id>" }`. The API limits options to active
`ITSupport`/`HRAdmin` users in the ticket's department; SuperAdmins can manage tickets. IT Support and HR
details use the same backend flow when ticket HTTP mode is enabled.

## Planned endpoints

| Area | Endpoints |
|---|---|
| Session | `GET /auth/me` (validate the token on startup) |
| Employee tickets | `GET /tickets?search&status&priority&sortField&sortDirection&page&pageSize`, `POST /tickets` (multipart: fields plus files), `GET /tickets/{id}`, `POST /tickets/{id}/reopen { reason }`, `POST /tickets/{id}/feedback { rating, comment }` |
| Comments and history | `GET /tickets/{id}/comments`, `POST /tickets/{id}/comments { message, internal }`, `GET /tickets/{id}/history` |
| IT Support | `GET /support/dashboard`, `GET /support/tickets?scope=queue\|assigned\|history&...`, `GET /support/agents`, `POST /tickets/{id}/status { status, note }` |
| HR | `GET /hr/dashboard`, `GET /hr/requests?scope=new\|approvals\|active\|completed&...`, `POST /tickets/{id}/approval { decision, note }` |
| Admin | `GET /admin/dashboard`, `GET /admin/tickets?...`, `GET/POST/PUT /users`, `POST /users/{id}/active { active }`, `GET/POST/PUT /departments`, `POST /departments/{id}/active`, `GET/POST/PUT /categories`, `POST /categories/{id}/active`, `GET/PUT /settings/sla` |
| Reports | `GET /reports?from&to` returning **aggregated** numbers (counts, monthly trend, resolution times). Never ship every ticket to the browser. Also return `resolvedAt` per ticket for exports |
| Notifications | `GET /notifications`, `POST /notifications/{id}/read`, `POST /notifications/read-all` |

Business rules the server must enforce are documented in the frontend files `shared/utils/ticket-rules.ts`,
`staff-rules.ts`, `hr-rules.ts`, `user-rules.ts`, `config-rules.ts` and `settings-rules.ts`.
They are plain functions with tests, so they are the specification.