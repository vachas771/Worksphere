# Angular Integration Guide

How the Angular frontend talks to the WorkSphere API. For every endpoint see `API-Reference.md` or Swagger.

## 1. Setup

- API base URL (development): `http://localhost:5180`. Keep it in the Angular environment files; never hard-code it in services.
- **CORS:** the API only accepts browser calls from the origins listed in `Cors:AllowedOrigins`
  (default `http://localhost:4200`). The origin must match exactly (scheme, host and port). A different dev port
  needs to be added to the API configuration.
- The API accepts: methods GET, POST, PUT, DELETE; request headers `Authorization`, `Content-Type`, `Accept`.
  Angular can read these response headers: `Content-Disposition`, `Location`, `Retry-After`.
- Do **not** send cookies (`withCredentials` stays off). Authentication is the `Authorization` header.

## 2. Authentication flow

1. **Login:** `POST /api/auth/login` with email and password. The response has `token` (access token, about 60 minutes),
   `refreshToken` (7 days), their expiry times, and `user` (id, name, email, roles).
2. **Every API call** (except login, register, refresh, logout, health) sends `Authorization: Bearer <token>`.
3. **When a call returns 401:** call `POST /api/auth/refresh` with the refresh token. Store the NEW `token` AND the NEW
   `refreshToken` (the old refresh token stops working immediately), then repeat the original call once.
4. **Only one refresh at a time.** If several calls fail with 401 together, they must wait for the same single refresh
   request. Refreshing in parallel with the same token makes the server treat the second attempt as token theft and
   can end the session (a 30-second grace period softens this but is not a substitute).
5. **Refresh fails with 401** (token expired, revoked, or user deactivated): clear everything and show the login page.
6. **Logout:** `POST /api/auth/logout` with the refresh token, then clear the stored tokens (the API always answers 204).
7. Do not decode the JWT to decide permissions. Roles can change at any moment; use `GET /api/auth/me` for the
   current roles, and `GET /api/tickets/{id}/actions` for per-ticket permissions.

**Storing tokens.** The refresh token is a credential that lasts 7 days, and any script running on the page (XSS)
could read it from browser storage. Reduce the risk: keep the access token in memory only, never log or display
tokens, avoid third-party scripts, and keep Angular's built-in HTML sanitising on. (A hardened production option is
an HttpOnly cookie, which needs a backend change.)

## 3. Role-based screens

The roles are `Employee`, `ITSupport`, `HRAdmin`, `SuperAdmin`. Use them to choose menus and routes (route guards),
but remember the **server enforces everything**: a hidden button is a convenience, never the protection.

| Role | Typical screens |
|---|---|
| Employee | My tickets, create ticket, ticket detail, my assets, notifications |
| ITSupport / HRAdmin | Department queue, ticket detail with actions, SLA dashboard, workload |
| SuperAdmin | Everything above for all departments, plus users, departments, categories, SLA policies, assets |

## 4. Error handling (one interceptor is enough)

Every error body has `title`, `status`, `detail` and `traceId`. Validation errors (400) also have
`errors` = `{ "fieldName": ["message", ...] }` with camelCase field names matching the request JSON.

| Status | What to do |
|---|---|
| 400 with `errors` | Show the messages next to the matching form fields |
| 400 without `errors` | Show `detail` (a business rule, e.g. "A retired asset cannot be assigned.") |
| 401 | Try the refresh flow once, otherwise go to login |
| 403 | Show "you don't have permission" (`detail` explains why) |
| 404 | "Not found" page or message |
| 409 | Show `detail` (duplicate, wrong status, or "changed by someone else": offer to reload) |
| 429 | Wait `Retry-After` seconds, then retry |
| 500 | Generic message and show the `traceId` so support can find it in the log |

Login failures (401) carry the reason in the body: `errors[0]` (for example "Invalid email or password.").

## 4b. Data conventions

- JSON property names are camelCase. Enums are text (`"InProgress"`), in requests as well as responses.
- **All dates are UTC and end in `Z`.** Convert to the user's local time only when displaying. `PurchaseDate` and the
  `from`/`to` filters are calendar dates.
- Paged lists return `{ items, page, pageSize, totalCount, totalPages, hasPrevious, hasNext }`. Page numbers start at 1.
  `pageSize` is at most 100.
- Fixed lists (statuses, priorities, asset types...) and limits come from `GET /api/meta/lookups`: use it for dropdowns
  and for upload validation (size, allowed extensions).

## 5. Screens and the endpoints behind them

**Create ticket:** `GET /api/categories` (category dropdown), `GET /api/assets/my` (optional asset), `POST /api/tickets`.
The department is chosen by the server from the category.

**My tickets:** `GET /api/tickets/my` with filters `status, priority, search, assetId, sortBy, sortDirection, page, pageSize`.

**Ticket detail:** `GET /api/tickets/{id}`, `GET /api/tickets/{id}/actions` (which buttons to show),
`GET /api/tickets/{id}/comments`, `/history`, `/attachments`, `/feedback`.
Buttons map to: `POST .../comments`, `POST .../attachments`, `POST .../close`, `POST .../reopen`, `POST .../feedback`,
and for staff `POST .../assign`, `POST .../accept`, `PUT .../status`, plus `GET .../assignable-staff` for the assign dropdown.

**Department queue (staff):** `GET /api/tickets` with the same filters plus `assignedToUserId` and `slaBreached`.

**Dashboards:** `GET /api/dashboard/summary` (cards and status/priority charts), `/trend` (line chart: one point per
day, empty days included), `/departments` (table), `/sla` (compliance gauges), `/workload` (bar chart per staff member).
All accept `from`, `to` (dates, `to` inclusive) and `departmentId`.

**Notifications:** poll `GET /api/notifications/unread-count` about every 30 to 60 seconds for the badge; load
`GET /api/notifications` when the panel opens; `POST /api/notifications/{id}/read` and `/read-all`.

**Files:** upload with `multipart/form-data` (field name `file`; limits from `/api/meta/lookups`). Download with
`GET /api/attachments/{id}/download` through the HTTP client as a binary response (a plain link cannot send the
Authorization header), take the file name from `Content-Disposition`, and save the data as a file.

**Admin:** `/api/users` (roles, department, active flag), `/api/departments`, `/api/categories`,
`/api/sla/policies`, `/api/assets`.

## 6. Generating a typed client (optional)

Swagger publishes the whole API description at `/swagger/v1/swagger.json`. OpenAPI generators for Angular (for example
`ng-openapi-gen` or `openapi-generator`) can create TypeScript models and services from it, so the frontend types always
match the backend. Regenerate after every backend change.

## 7. Integration checklist

- [ ] Angular origin is in `Cors:AllowedOrigins`; a login call from the browser succeeds
- [ ] Access token attached to every call; refresh on 401 with a single in-flight refresh
- [ ] Login page shown when refresh fails; logout calls `/api/auth/logout`
- [ ] One error interceptor maps the status table above
- [ ] Dates are displayed in local time; sent date filters are plain dates
- [ ] Buttons on the ticket page come from `/actions`
- [ ] File upload and download tested (including a file over the limit)
- [ ] Employee, support and admin accounts each tested end to end
- [ ] Notification badge updates; marking as read works