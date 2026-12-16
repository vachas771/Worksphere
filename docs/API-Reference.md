# WorkSphere API Reference

Base URL (development): `http://localhost:5180`. Interactive docs: `/swagger`.

## Conventions

| Topic | Rule |
|---|---|
| Authentication | `Authorization: Bearer <token>` (get it from `POST /api/auth/login`). Tokens last 60 minutes. Roles and active status are checked against the database on every request. |
| Format | JSON. Property names are camelCase. Enums are text (`"InProgress"`). All dates are UTC (`2026-12-11T08:30:00Z`). |
| Paged lists | `?page=1&pageSize=10` (max 100). Response: `{ items, page, pageSize, totalCount, totalPages, hasPrevious, hasNext }` |
| Errors | `{ "title", "status", "detail", "instance", "traceId" }` |
| Validation errors (400) | Same shape plus `"errors": { "fieldName": ["message"] }` |
| Rate limits | Login/register: 10 per minute per IP. Everything else: 300 per minute per user. Exceeded: `429` with `Retry-After`. |

### Status codes

| Code | Meaning |
|---|---|
| 200 / 201 / 204 | OK / created (with `Location`) / OK with no body |
| 400 | Invalid input or a business rule was broken |
| 401 | No token, invalid or expired token, or deactivated account |
| 403 | Logged in but not allowed (wrong role, or not your ticket/department) |
| 404 | Does not exist |
| 409 | Conflicts with existing data (duplicate, wrong status, record in use, edited by someone else) |
| 413 / 429 / 500 | Request too large / too many requests / server error (use `traceId` to find it in the log) |

### Roles

`Employee`, `ITSupport`, `HRAdmin`, `SuperAdmin`. "Staff" below means ITSupport, HRAdmin and SuperAdmin.
Staff see tickets of **their own department**; SuperAdmin sees everything; an employee sees tickets they created.

## Endpoints

**Auth**

| Method | URL | Who | Success | Other codes |
|---|---|---|---|---|
| POST | `/api/auth/register` | public | 201 | 400, 429 |
| POST | `/api/auth/login` | public | 200 (returns `token`) | 400, 401, 429 |
| GET | `/api/auth/me` | any logged-in | 200 | 401 |

**Users** (SuperAdmin)

| Method | URL | Success | Other codes |
|---|---|---|---|
| GET | `/api/users?search&role&departmentId&isActive&page&pageSize` | 200 | 403 |
| GET | `/api/users/{id}` | 200 | 403, 404 |
| PUT | `/api/users/{id}/roles` `{ "roles": ["Employee","ITSupport"] }` | 200 | 400, 404, 409 |
| PUT | `/api/users/{id}/department` `{ "departmentId": 1 }` | 200 | 400, 404 |
| PUT | `/api/users/{id}/status` `{ "isActive": false }` | 200 | 400, 404, 409 |

**Departments and categories** (read: any logged-in; write: SuperAdmin)

| Method | URL | Success | Other codes |
|---|---|---|---|
| GET | `/api/departments?includeInactive` | 200 | |
| GET | `/api/departments/{id}` | 200 | 404 |
| POST | `/api/departments` `{ name, description, isSupportDepartment }` | 201 | 400, 403, 409 |
| PUT | `/api/departments/{id}` `{ name, description, isSupportDepartment, isActive }` | 200 | 400, 403, 404, 409 |
| DELETE | `/api/departments/{id}` | 204 | 403, 404, 409 |
| GET | `/api/categories?departmentId&includeInactive` | 200 | |
| GET | `/api/categories/{id}` | 200 | 404 |
| POST | `/api/categories` `{ name, description, departmentId }` | 201 | 400, 403, 409 |
| PUT | `/api/categories/{id}` `{ name, description, departmentId, isActive }` | 200 | 400, 403, 404, 409 |
| DELETE | `/api/categories/{id}` | 204 | 403, 404, 409 |

**Tickets**

| Method | URL | Who | Success | Other codes |
|---|---|---|---|---|
| POST | `/api/tickets` `{ title, description, categoryId, priority }` | any logged-in | 201 | 400 |
| GET | `/api/tickets/my` | any logged-in (own tickets) | 200 | 400 |
| GET | `/api/tickets` | staff | 200 | 400, 403 |
| GET | `/api/tickets/{id}` | requester, assignee, department staff, SuperAdmin | 200 | 403, 404 |
| GET | `/api/tickets/{id}/history` | same as above | 200 | 403, 404 |
| GET | `/api/tickets/{id}/assignable-staff` | staff of the ticket | 200 | 403, 404 |
| POST | `/api/tickets/{id}/assign` `{ assigneeUserId }` | staff of the ticket | 200 | 400, 403, 409 |
| POST | `/api/tickets/{id}/accept` | staff of the ticket | 200 | 403, 409 |
| PUT | `/api/tickets/{id}/status` `{ status, notes, resolutionNotes }` | staff of the ticket | 200 | 400, 403, 409 |
| POST | `/api/tickets/{id}/close` | requester or staff | 200 | 403, 409 |
| POST | `/api/tickets/{id}/reopen` `{ reason }` | requester (resolved, within 7 days) or staff | 200 | 400, 403, 409 |

List filters (`/my` and `/`): `status, priority, categoryId, departmentId, assignedToUserId, search, slaBreached, sortBy (createdAt|updatedAt|dueDate|priority|ticketNumber|title), sortDirection (asc|desc), page, pageSize`.

Status workflow: `Created -> PendingAssignment -> Assigned -> InProgress -> (OnHold) -> Resolved -> Closed`, and `Reopened`.
`OnHold` needs `notes`; `Resolved` needs `resolutionNotes`.

**Comments, attachments, feedback** (anyone who can view the ticket)

| Method | URL | Notes | Success | Other codes |
|---|---|---|---|---|
| GET | `/api/tickets/{ticketId}/comments` | internal notes only for staff | 200 | 403, 404 |
| POST | `/api/tickets/{ticketId}/comments` `{ content, isInternal }` | internal notes: staff only; closed tickets: 409 | 201 | 400, 403, 409 |
| GET | `/api/tickets/{ticketId}/attachments` | | 200 | 403, 404 |
| POST | `/api/tickets/{ticketId}/attachments` | `multipart/form-data`, field `file`; max 5 MB; png jpg jpeg pdf txt log csv docx xlsx; max 10 per ticket | 201 | 400, 403, 409, 413 |
| GET | `/api/attachments/{id}/download` | file download | 200 | 403, 404 |
| GET | `/api/tickets/{ticketId}/feedback` | | 200 | 403, 404 |
| POST | `/api/tickets/{ticketId}/feedback` `{ rating (1-5), comments }` | requester only, resolved or closed ticket, once | 201 | 400, 403, 409 |

**Assets** (registry: ITSupport and SuperAdmin; `/my` and single reads: see notes)

| Method | URL | Who | Success | Other codes |
|---|---|---|---|---|
| GET | `/api/assets?search&assetType&status&assignedToUserId&unassigned&page&pageSize` | ITSupport, SuperAdmin | 200 | 403 |
| GET | `/api/assets/my` | any logged-in (assets assigned to you) | 200 | |
| GET | `/api/assets/{id}` | asset managers or the assigned user | 200 | 403, 404 |
| POST | `/api/assets` `{ assetTag, name, assetType, serialNumber, purchaseDate }` | ITSupport, SuperAdmin | 201 | 400, 403, 409 |
| PUT | `/api/assets/{id}` `{ name, assetType, serialNumber, status, purchaseDate }` | ITSupport, SuperAdmin | 200 | 400, 403, 404, 409 |
| PUT | `/api/assets/{id}/assignment` `{ "userId": "..." }` (null = return to stock) | ITSupport, SuperAdmin | 200 | 400, 403, 404 |
| DELETE | `/api/assets/{id}` | SuperAdmin | 204 | 403, 404, 409 |

Asset types: `Laptop, Desktop, Printer, Phone, NetworkDevice, Other`. Statuses: `Active, InRepair, Retired`.
A ticket can link to an asset with `assetId` (only one assigned to the person creating the ticket, not retired).
Ticket lists accept `assetId` as a filter.

**SLA and notifications**

| Method | URL | Who | Success | Other codes |
|---|---|---|---|---|
| GET | `/api/sla/policies` | any logged-in | 200 | |
| PUT | `/api/sla/policies/{priority}` `{ responseMinutes, resolutionMinutes }` | SuperAdmin | 200 | 400, 403 |
| POST | `/api/sla/escalations/run` | SuperAdmin | 200 | 403 |
| GET | `/api/notifications?unreadOnly&page&pageSize` | own notifications | 200 | |
| GET | `/api/notifications/unread-count` | own | 200 | |
| POST | `/api/notifications/{id}/read` | own | 204 | 404 |
| POST | `/api/notifications/read-all` | own | 200 | |

**Dashboard** (all accept `?from=yyyy-MM-dd&to=yyyy-MM-dd&departmentId=`)

| Method | URL | Who | Success | Other codes |
|---|---|---|---|---|
| GET | `/api/dashboard/summary` | any logged-in (scoped by role) | 200 | 400, 403 |
| GET | `/api/dashboard/trend` | any logged-in | 200 | 400 |
| GET | `/api/dashboard/departments` | staff | 200 | 403 |
| GET | `/api/dashboard/sla` | staff | 200 | 403 |
| GET | `/api/dashboard/workload` | staff | 200 | 403 |

**Health**: `GET /api/health`, `GET /api/health/database` (200 / 503).

## Testing every API in Postman

1. **Environment:** create an environment `WorkSphere Local` with variable `baseUrl` = `http://localhost:5180`. Use `{{baseUrl}}/api/...` in every URL.
2. **Import everything at once:** Postman -> Import -> paste `{{baseUrl}}/swagger/v1/swagger.json`. Postman creates a request for every endpoint with its body shape.
3. **Tokens:** log in as each user (admin, employee, support) and keep one variable per user (`adminToken`, `employeeToken`, `supportToken`). Put this in the login request's *Tests/Scripts -> Post-response* tab:
   `pm.environment.set("employeeToken", pm.response.json().token);`
   Use **Authorization -> Bearer Token -> `{{employeeToken}}`** on the requests of that user.
4. **Order that works:** register users -> admin sets roles/departments (`/api/users`) -> employee creates a ticket -> support accepts -> status changes -> comments/attachments -> resolve -> employee closes or rates -> dashboard.
5. For every endpoint check: the success status, a call **without** a token (401), a call with the **wrong role** (403), and bad input (400).
6. File upload: **Body -> form-data**, key `file` (type *File*).
7. Placeholders such as `{id}` in documents always mean "replace with a real number".