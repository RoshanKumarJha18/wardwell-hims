# Wardwell API

The base path is `/api`. Send JSON and the header `X-Wardwell-Client: web` with every mutation. Preserve the HttpOnly session cookie returned by sign-in. Amounts use integer paise. Hospital appointment dates use `YYYY-MM-DD` and times use `HH:mm` in Asia/Kolkata. Admission and discharge timestamps use UTC ISO strings.

## Sessions

| Method | Route | Result |
| --- | --- | --- |
| GET | /health | Service and database readiness |
| GET | /auth/options | Whether one-click reviewer access is enabled |
| POST | /auth/login | Send `email` and `password` to open a session |
| POST | /auth/demo | Send a seeded `role` to open an enabled reviewer session |
| GET | /auth/me | Current user's public profile |
| POST | /auth/logout | Revoke session and clear cookie |

## Directory and schedule

| Method | Route | Roles | Action |
| --- | --- | --- | --- |
| GET | /overview | Admin, Reception | Counts, weekly visits, bed capacity and today's schedule |
| GET | /patients | Admin, Reception, Doctor | Directory, scoped to assigned patients for Doctor |
| POST | /patients | Admin, Reception | Register patient and generate UHID |
| GET | /patients/:id | Admin, Reception, Doctor | Demographics, appointments and admission history. Doctor receives assigned clinical records. |
| PUT | /patients/:id | Admin, Reception | Update demographics |
| GET | /doctors | All signed-in staff | Profiles and availability |
| POST | /doctors | Admin | Create doctor |
| PUT | /doctors/:id | Admin | Update profile and schedule |
| GET | /appointments | Admin, Reception, Doctor | Appointment list, scoped to the signed-in doctor |
| GET | /appointments/:id | Admin, Reception, Doctor | Appointment and signed consultation |
| POST | /appointments | Admin, Reception | Book a free half-hour slot |
| PATCH | /appointments/:id/status | Admin, Reception | Confirm, check in or cancel |
| POST | /appointments/:id/consultation | Admin, assigned Doctor | Sign the consultation and complete the visit |

A patient body contains `name`, `dob`, `gender`, `phone`, `address` and `emergencyContact`. An appointment accepts patient and doctor IDs, `date`, `time` and `reason`. Department is copied from the doctor. A consultation accepts `symptoms`, `diagnosis`, `notes`, `advice` and a `prescription` array of name/instructions pairs. Doctor availability uses day numbers 0–6 (Sunday–Saturday), an inclusive `start` and an exclusive `end`.

## Inpatient care and finance

| Method | Route | Roles | Action |
| --- | --- | --- | --- |
| GET | /beds | Admin, Reception | Bed inventory with availability and current occupant |
| POST | /beds | Admin | Add number, room, ward and type |
| PATCH | /beds/:id/status | Admin | Mark an unoccupied bed Available, Cleaning or Maintenance |
| GET | /admissions | Admin, Reception, Billing | Inpatient stays with totals and payment status |
| POST | /admissions | Admin, Reception | Admit and atomically claim an available bed |
| GET | /admissions/:id | Admin, Reception, Billing | Stay, itemised bill, payments and discharge summary |
| GET | /rates | Admin, Reception, Billing | Configured sample charge categories and rates |
| POST | /admissions/:id/items | Admin, Billing | Add one charge to an open admission |
| POST | /admissions/:id/payments | Admin, Billing | Record a positive payment within the unpaid balance |
| POST | /admissions/:id/discharge | Admin, Reception | Validate settled bill, close admission and release bed |

Admission accepts patient, doctor and bed IDs, `admittedAt` and `reason`. Discharge accepts `diagnosis`, `summary`, `advice`, `followUp` and `dischargedAt`. The server records the signing user.

### Example charge

```json
{
  "category": "Room / bed",
  "description": "General ward · one night",
  "quantity": 2,
  "unitPaise": 150000,
  "requestId": "e690be2b-832d-46e0-9015-1328f765f60d"
}
```

### Example payment

```json
{
  "amountPaise": 100000,
  "mode": "UPI",
  "reference": "DEMO-RECEIPT",
  "requestId": "8b81bcb5-b072-4aa2-8661-d3027355de10"
}
```

Generate a new UUID for each distinct charge or payment. Retrying the same request with the same ID returns the recorded result. Modes include Cash, Card, UPI and Bank transfer.

## Responses

Successful creates return 201, reads and financial updates return 200, and logout and bed-status updates return 204. Errors return a JSON object with an `error` message. Common statuses are 401 for a missing or expired session, 403 for a denied action, 404 for missing or unassigned records, 409 for conflicting bookings, occupancy or payment state, 422 for invalid input and 429 for sign-in rate limiting.

Executable request examples are in [the integration tests](../backend/test/workflow.test.js). Field names and input limits are in [the validation schemas](../backend/src/validators/forms.js).
