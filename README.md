# Krishna's Kitchen

Welcome to the Krishna's Kitchen application source code. This software provides a high-converting customer ordering interface, perfectly mapped alongside an asynchronous Kitchen Display System (admin panel).

## Architecture
- **Frontend Engine**: Vanilla JS bundled via Vite. High-performance, low-latency.
- **Backend Server**: Node.js + Express.js.
- **Database**: SQLite3 (`kitchen.sqlite`). Guarantees permanent data persistence without external database hosting.

## Included Features
- **Mobile-first UI/UX**: Includes advanced scroll-snapping, interactive modals, and localized menu loading.
- **Multi-phase Checkout**: Captures required Customer Name, Phone, and Order Types (Pickup vs Delivery handling).
- **Admin Dashboard (KDS)**: Kanban grid for kitchen workers. Contains flashing alerts, mock buzzer notifications, and real-time polling logic.

---

## 🚀 Quick Start Guide (For Developers and Buyers)

To run this application locally precisely the way you'll deploy it to the cloud:

### 1. Installation
Navigate into the root directory and install dependencies for both the frontend and backend.
```bash
# Inside the root folder (krishnas-kitchen)
npm install

# Inside the backend folder
cd backend
npm install
```

### 2. Compilation
Compile the frontend dashboard so the backend Express router can correctly ingest and proxy it.
```bash
npm run build
```

### 3. Execution
Start the persistent server.
```bash
cd backend
npm start
```
*The full-stack application is now active on `http://localhost:3000`! Both the customer front-page and backend API are hosted together simultaneously.*

---

## 🔒 Security Information

To access the Kitchen Admin Dashboard:
1. Navigate to: `http://localhost:3000/admin.html`
2. Enter the default secure passcode: **`krishna2026`**

*You can alter this password by modifying the source logic inside `krishnas-kitchen/backend/server.js` matching `requireAuth` against `admin.html` local state headers.*

---

## 📱 SMS Notifications (Twilio)

The backend is professionally packaged with a Twilio SMS Client to send automated texts directly to your phone when new orders arrive.

### To Activate SMS:
1. Register for a [Twilio](https://www.twilio.com/) API account.
2. Open the `/backend/.env` file and insert your API credentials:
   ```env
   TWILIO_ACCOUNT_SID=your_actual_sid
   TWILIO_AUTH_TOKEN=your_actual_token
   TWILIO_PHONE_NUMBER=+1234567890
   ADMIN_PHONE_NUMBER=+9998887776
   ```
3. Restart the backend server. Real text messages will now instantly fire when a customer checks out! 
*(Note: If no API keys are provided, the software gracefully ignores them and prints a reliable debug mock message into the Node server output so nothing ever breaks).*
