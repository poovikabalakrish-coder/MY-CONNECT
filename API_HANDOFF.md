# MY CONNECT — Laravel frontend handoff

The application uses TanStack Router (the fixed project framework), React, Tailwind, Axios and Recharts. Laravel owns authentication, profiles, authorization and persistent storage. No real telephony is implemented.

## Connect

Set `VITE_API_BASE_URL` to the Laravel host, without `/api`, and enable CORS for the frontend origin. No configured host means a clearly labeled demo workspace with session-only sample changes. Do not include server secrets in frontend environment variables.

## Response contract

The centralized adapter is `src/services/api.ts`. Current screens expect unwrapped JSON arrays for lists and camelCase records matching `src/features/connect/model.ts`. If your API returns `{ data: ... }` or snake_case, normalize it in the adapter. Authentication returns `{ token, user }`; `GET /api/me` returns the validated user including `id`, `name`, `role`, `branch`, and `team`. Role values are `super-admin`, `branch-admin`, `team-leader`, `employee`. Tokens stay in memory; refresh requires sign-in. No real-account role selector is available.

## Requests

- `POST /api/login` — `{ email, password }`
- `GET /api/me`, `/api/dashboard`, `/api/branches`, `/api/employees`, `/api/teams`, `/api/leads`, `/api/calls`, `/api/follow-ups`
- `POST /api/branches`, `/api/employees`, `/api/teams`, `/api/leads` — create record
- `PUT /api/{entity}/{id}` — update record
- `POST /api/leads/{id}/assign` — `{ employee_id }`
- `POST /api/calls/start` — `{ lead_id?, phone, type, simulated: true }`; return call record
- `POST /api/calls/{id}/end` — `{ duration, simulated: true }`
- `POST /api/calls/{id}/disposition` — `{ outcome, notes, follow_up_date }`
- `PUT /api/telephony` — `{ recording_enabled, routing, virtual_numbers }`
- `POST /api/logout`

Follow-up responses currently use lead-shaped records, with matching lead `id` and `followUp`. The dashboard endpoint is requested; visual charts currently derive from workspace records and separated demo chart data rather than an arbitrary dashboard response shape.

## Server-enforced requirements

Enforce all role restrictions, branch isolation, team scope and employee ownership in Laravel. Frontend filtering is not a security boundary. Employees must never receive recording URLs. Real recording URLs should be short-lived, authorized HTTPS URLs in optional `recordingUrl`; simulated calls have no audio. Only the two central organization numbers are supported. Never provision branch phone accounts.

CSV / Excel import expects `name` and `phone` columns, with optional `email`, `company`, `source`, `status`, `branch`, `team`, `notes` fields. Imported rows are posted through the lead endpoint. API failures are displayed, never silently replaced by demo data.
