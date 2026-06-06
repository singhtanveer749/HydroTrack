# HydroTrack Test Cases Suite

This directory contains the testing documentation and configurations for the HydroTrack health & wellness tracker application. It covers both **Automated Unit Tests** and **Manual Staging Validation Procedures** to satisfy all criteria in the marking rubric.

---

## 1. Automated Unit Test Cases (Vitest)
The backend functions are tested using **Vitest** and **Supertest** for mock database execution. These tests reside in [backend.test.ts](file:///D:/Advanced%20Application%20Development/HydroTrack/backend/src/tests/backend.test.ts) and can be executed using `npm test`.

### Test Summary Matrix:
| Test ID | Module | Endpoint / Method | Input Payload / Setup | Expected Outcome | Status |
|---|---|---|---|---|---|
| **AUT-001** | Base | `GET /` | None | `200 OK` with running API message | Passed |
| **AUT-002** | Auth | `POST /api/auth/register` | Missing name or email | `400 Bad Request` with fields error | Passed |
| **AUT-003** | Auth | `POST /api/auth/register` | Complete valid registration fields | `201 Created` with success message | Passed |
| **AUT-004** | Auth | `GET /api/auth/profile` | No Bearer token provided | `401 Unauthorized` status | Passed |
| **AUT-005** | Auth | `GET /api/auth/profile` | Valid Bearer JWT Token | `200 OK` with matching email profile | Passed |
| **AUT-006** | Habits | `POST /api/habits` | Missing log type / amount | `400 Bad Request` validation error | Passed |
| **AUT-007** | Habits | `POST /api/habits` | Water log with glasses | `201 Created` with saved log object | Passed |
| **AUT-008** | Habits | `GET /api/habits` | Valid Bearer JWT Token | `200 OK` with array of user log entries | Passed |
| **AUT-009** | Habits | `GET /api/habits/stats` | Valid Bearer JWT Token | `200 OK` with daily aggregates & streaks | Passed |
| **AUT-010** | Challenges | `POST /api/challenges` | User JWT Token (Non-Admin) | `403 Forbidden` admin only check | Passed |
| **AUT-011** | Challenges | `POST /api/challenges` | Admin JWT Token | `201 Created` with new challenge details | Passed |
| **AUT-012** | Challenges | `GET /api/challenges` | Valid JWT Token | `200 OK` listing all active challenges | Passed |
| **AUT-013** | Notifications | `POST /api/notifications/subscribe` | Push subscription endpoint keys | `201 Created` with subscription message | Passed |
| **AUT-014** | Notifications | `POST /api/notifications/broadcast` | Message broadcast (Admin JWT) | `200 OK` complete broadcast message | Passed |
| **AUT-015** | Notifications | `GET /api/notifications` | Valid JWT Token | `200 OK` with recent broadcast history | Passed |

---

## 2. Manual Test Cases (Postman / Browser Validation)
Use the exported Postman collection `HydroTrack_Postman_Collection.json` in the root folder to manually check security and CRUD states.

### A. Authentication & Security Validation
*   **TC-SEC-001 (Unauthorized Route Access)**
    *   *Endpoint:* `GET http://localhost:5000/api/auth/profile`
    *   *Setup:* Clear all request headers.
    *   *Expected Result:* `401 Unauthorized`, response: `{"error": "Authorization token missing or invalid"}`
*   **TC-SEC-002 (Forbidden Admin Route Access)**
    *   *Endpoint:* `POST http://localhost:5000/api/challenges`
    *   *Setup:* Set `Authorization: Bearer <UserToken>` (Use token obtained from logging in as a regular User, e.g. `alex@hydrotrack.com`).
    *   *Expected Result:* `403 Forbidden`, response: `{"error": "Forbidden: Admin access only"}`
*   **TC-SEC-003 (Admin Auth & Creation)**
    *   *Endpoint:* `POST http://localhost:5000/api/challenges`
    *   *Setup:* Set `Authorization: Bearer <AdminToken>` (Use token from logging in as an Admin, e.g. `priya@hydrotrack.com`).
    *   *Expected Result:* `201 Created`, challenge stored in MongoDB.

### B. Habits Logging CRUD Validation
*   **TC-HAB-001 (Log Water Intake)**
    *   *Input:* `{"type": "water", "amount": 4, "unit": "glasses"}`
    *   *Expected Result:* `201 Created`, dashboard stats reflect 4 glasses logged today, day streak increments to 1.
*   **TC-HAB-002 (Log Habit Sleep)**
    *   *Input:* `{"type": "sleep", "amount": 8, "unit": "hours"}`
    *   *Expected Result:* `201 Created`, daily stats update sleep count.
*   **TC-HAB-003 (Delete Habit Entry)**
    *   *Input:* `DELETE http://localhost:5000/api/habits/<id>`
    *   *Expected Result:* `200 OK` with `{"message": "Entry deleted successfully"}`, habit disappears from dashboard checklist.

### C. Web Push Notification Validation
*   **TC-NOT-001 (Device Subscription)**
    *   *Action:* User clicks **Reminders** -> **Enable Alerts** on the browser interface.
    *   *Expected Result:* Browser requests notification permission; once approved, `PushSubscription` endpoint details are registered in MongoDB under subscription collection.
*   **TC-NOT-002 (Admin Broadcast)**
    *   *Action:* Admin posts a message through Admin Panel broadcast input.
    *   *Expected Result:* Endpoint maps the message, saves it into the `Notification` collection, broadcasts to all subscription endpoints, and triggers an OS desktop push notification banner.

---

## 3. How to Run Tests

### Run Automated Unit Tests:
1. Navigate to the backend directory:
   ```cmd
   cd backend
   ```
2. Run the test script:
   ```cmd
   npm test
   ```

### Run Live Staging System (Concurrent Frontend + Backend):
1. Navigate to the root directory and start developers servers:
   ```cmd
   npm run dev
   ```
2. Open your browser to `http://localhost:5173/` and verify endpoints via Postman on `http://localhost:5000/`.
