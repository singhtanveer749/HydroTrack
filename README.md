# HydroTrack PWA - Full Stack Health & Wellness App

HydroTrack is a premium Progressive Web Application (PWA) designed for wellness and habit tracking, specifically water intake, sleep cycles, and exercise logs. It features secure JWT authentication, offline capability, admin dashboards, weekly challenges, and secure push notifications.

---

## 🚀 Key Features

*   **PWA Cache Support & Offline Logging**: Implements service worker caching for application shell and offline queues. Habit logs sync automatically with MongoDB when the network is restored.
*   **Daily Goal Progression & Habit Streaks**: Real-time hydration trackers and automated streak calculations based on chronological logging.
*   **Administrative Management**: Admin-only panels to post weekly challenges and broadcast push notifications to all active user devices.
*   **Developer Testing**: Full coverage unit testing suite with 15 passing test cases.

---

## 🛠️ Architecture & Technologies

*   **Frontend**: React (Vite), TypeScript, Lucide Icons, Custom Glassmorphic CSS.
*   **Backend**: Node.js, Express, TypeScript, Vitest, Supertest, Web-Push API.
*   **Database**: MongoDB (Mongoose schemas for Users, Habits, Streaks, Challenges, PushSubscriptions, and Announcements).

---

## 🏃 Setup & Launch

1.  **Dependencies**: Install backend, frontend, and root node modules:
    ```cmd
    npm install
    npm run install:all
    ```
2.  **Database**: Start your local MongoDB server (default URI: `mongodb://127.0.0.1:27017/hydrotrack`).
3.  **Environment Setup**: Verify environment configurations in `backend/.env`.
4.  **Dev Server Launch**: Start both servers concurrently:
    ```cmd
    npm run dev
    ```
    *   **Frontend Client**: `http://localhost:5173/`
    *   **Backend API Port**: `http://localhost:5000/`

---

## 🧪 Testing

Execute the test suite containing 15 automated test cases validating authentication, model schemas, habits logging, active challenges, and push notification endpoints:
```cmd
npm test
```
See `/testcases` folder for detailed test suite execution summaries.
