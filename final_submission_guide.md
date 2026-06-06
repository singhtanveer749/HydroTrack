# HydroTrack - Final Submission & Report Guide

This document provides step-by-step instructions and technical explanations that you can copy and paste directly into your final Word report (`Tanveer_Singh_Final_Report.docx`) to satisfy all the requirements in the marking rubric.

---

## 1. GitHub Repository & Push (Due Tomorrow!)
You provided your GitHub username: **`singhtanveer749`** and registered email: **`ts010.in@gmail.com`**.

I have already initialized git locally, created a `.gitignore`, and made 3 professional commits. Follow these commands to link it to your GitHub and push tonight:

1.  Open your browser and log in to [GitHub](https://github.com/).
2.  Create a new repository named `hydrotrack`. Do **not** check the box for "Add a README" (since we already created one).
3.  Open a command prompt (`cmd.exe`) in `D:\Advanced Application Development\HydroTrack` and run:
    ```cmd
    git remote add origin https://github.com/singhtanveer749/hydrotrack.git
    git branch -M main
    git push -u origin main
    ```
4.  **Screenshots Needed**:
    *   **GitHub Repository Page**: Open your browser at `https://github.com/singhtanveer749/hydrotrack` showing the `frontend/`, `backend/`, and `testcases/` folders.
    *   **Commit History**: Click on "3 Commits" link on your GitHub page and screenshot the history showing:
        1.  `docs(root): add root README with launch and testing instructions`
        2.  `feat(core): implement full-stack HydroTrack habit tracker and PWA capabilities`
        3.  `Initial commit for HydroTrack PWA`

---

## 2. Authentication & Security (10 Marks)

### A. Local Storage JWT Token Screenshot
1.  Open Chrome and navigate to `http://localhost:5173`.
2.  Register/Log in as a regular user (e.g. `alex@hydrotrack.com` / `password123`).
3.  Press **F12** to open Developer Tools.
4.  Go to the **Application** tab → **Local Storage** → `http://localhost:5173`.
5.  **Screenshot**: Capture the key `token` with its long JWT string value.

### B. Security Postman Verification
1.  **Protected Route WITHOUT Token (401 Response)**:
    *   In Postman, send a `GET` request to `http://localhost:5000/api/auth/profile`.
    *   Ensure the headers tab has no `Authorization` header.
    *   **Screenshot**: Show the status `401 Unauthorized` and the response body:
        ```json
        { "error": "Authorization token missing or invalid" }
        ```
2.  **Admin Route with Regular USER Token (403 Response)**:
    *   Send a `POST` request to `http://localhost:5000/api/challenges` with a JSON payload (e.g. `{"title": "Walk 10k steps"}`).
    *   Set `Authorization` header to `Bearer <User JWT Token>` (the token from logging in as Alex).
    *   **Screenshot**: Show the status `403 Forbidden` and the response:
        ```json
        { "error": "Forbidden: Admin access only" }
        ```

### C. VS Code `auth.ts` Middleware Screenshot
*   Open [backend/src/middleware/auth.ts](file:///D:/Advanced%20Application%20Development/HydroTrack/backend/src/middleware/auth.ts) in VS Code.
*   **Screenshot**: Capture the `authMiddleware` code (lines 12–31) showing `jwt.verify(token, secret)` verifying the token and populating `req.user`.

---

## 3. Unit Testing - Task 6 (5 Marks)

### A. Run and Screenshot Tests
1.  Open your terminal in `D:\Advanced Application Development\HydroTrack\backend`.
2.  Run the tests:
    ```cmd
    npm test
    ```
3.  **Screenshot**: Capture the terminal showing all **15 tests passing successfully** with green checkmarks (✓) and test suite details.

### B. Test File Assertions Screenshot
*   Open [backend/src/tests/backend.test.ts](file:///D:/Advanced%20Application%20Development/HydroTrack/backend/src/tests/backend.test.ts) in VS Code.
*   **Screenshot**: Capture lines 140–210 showing the `describe` and `it` blocks for Habits Controller API tests containing `expect()` assertions.

---

## 4. Debugging & Error Handling - Task 7 (5 Marks)

### A. Logger and Server Log Screenshot
*   Open the log file at [backend/logs/server.log](file:///D:/Advanced%20Application%20Development/HydroTrack/backend/logs/server.log).
*   **Screenshot**: Show the timestamped log entries (e.g. `[INFO] Connected to MongoDB...`, `[INFO] POST /api/habits`).

### B. VS Code Debugger Breakpoint Screenshot
1.  Open [backend/src/controllers/habits.ts](file:///D:/Advanced%20Application%20Development/HydroTrack/backend/src/controllers/habits.ts) in VS Code.
2.  Set a red breakpoint at line 53 (inside the `POST /` habit route handler).
3.  Click the **Run and Debug** icon on the VS Code left sidebar, and click "Start Debugging" (configured for Node.js).
4.  Log a habit from the frontend or send a POST request from Postman.
5.  **Screenshot**: Capture the full VS Code screen when the breakpoint is hit, showing the highlighted line and the **Variables panel** on the left showing local values (like `req.body` and `userId`).

### C. Handled 400 Bad Request Screenshot
*   In Postman, send a `POST` request to `http://localhost:5000/api/habits` with a header `Authorization: Bearer <token>` but an empty JSON body `{}`.
*   **Screenshot**: Show the status `400 Bad Request` and the handled JSON error response:
    ```json
    { "error": "Type, amount, and unit are required fields" }
    ```

---

## 5. Design Patterns & Code Quality (10 Marks)
Copy these explanations directly into your final report section on Design Patterns:

### Pattern 1: Observer Design Pattern (Web Push Notifications)
*   **Code Evidence**: Defined in [backend/src/controllers/notifications.ts](file:///D:/Advanced%20Application%20Development/HydroTrack/backend/src/controllers/notifications.ts) and [frontend/public/sw.js](file:///D:/Advanced%20Application%20Development/HydroTrack/frontend/public/sw.js).
*   **Explanation**: HydroTrack implements the **Observer Design Pattern** to support secure push messaging.
    *   **Subject**: The backend notification service (specifically the broadcast controller) acts as the Subject.
    *   **Observers**: The client device push subscriptions (registered browser endpoints stored in the `PushSubscription` MongoDB collection) act as the Observers.
    *   **Decoupled Push Dispatch**: When the administrator publishes a reminder, the Subject fetches all active subscription documents from MongoDB and dispatches the push payload via the Web Push protocol using the encrypted VAPID keys. The observers are notified asynchronously, triggering the browser service worker to slide out the OS desktop notification.

### Pattern 2: Singleton Design Pattern (Logger and Database Connection)
*   **Code Evidence**: Defined in [backend/src/utils/logger.ts](file:///D:/Advanced%20Application%20Development/HydroTrack/backend/src/utils/logger.ts) and [backend/src/server.ts](file:///D:/Advanced%20Application%20Development/HydroTrack/backend/src/server.ts).
*   **Explanation**: The **Singleton Design Pattern** is used to manage shared global objects that must have a single point of configuration and execution:
    1.  **Global Logger**: The `Logger` class controls access to a single file stream write queue (`logs/server.log`). By encapsulating all file append operations inside static methods, it prevents file access race conditions.
    2.  **Database Connection Manager**: Mongoose manages database connections internally via a Singleton instance. The `mongoose.connect()` call in `server.ts` establishes a single cached connection gateway reused across all route controllers, optimizing database scaling and connection pooling.
