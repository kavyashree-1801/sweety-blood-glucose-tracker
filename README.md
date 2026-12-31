
# Sweety – Blood Glucose Tracker

A full-stack web application that helps diabetes patients record and monitor their blood glucose readings. The application provides daily and monthly reports for patients and a dashboard for doctors.

## Features

### Patient
- Patient registration and login with authentication.
- Record blood glucose readings in mg/dL.
- Four daily reading slots:
  - Morning
  - After breakfast
  - After lunch
  - After dinner
- Input validation (40–600 mg/dL).
- View daily glucose reports.
- View month-to-date and previous-month reports.
- Visualize glucose trends through charts.

### Doctor
- Doctor dashboard.
- View patient glucose readings and reports.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Authentication | JWT |
| Charts | Recharts |

## Project Structure

```text
sweety-blood-glucose-tracker/
├── client/             # React frontend
├── server/             # Express backend
│   ├── scripts/        # Database seed script
│   ├── tests/          # Backend tests
│   └── .env.example    # Environment variable template
├── screenshots/        # Application screenshots
└── README.md
```

## Prerequisites

- Node.js
- npm
- PostgreSQL

## Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/kavyashree-1801/sweety-blood-glucose-tracker.git
cd sweety-blood-glucose-tracker
```

### 2. Configure the PostgreSQL database

Create a database named:

```sql
CREATE DATABASE sweety_db;
```

### 3. Configure the backend

Navigate to the server directory:

```bash
cd server
npm install
```

Create a `.env` file using `.env.example` and configure the database credentials and JWT secret.

Example:

```env
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=sweety_db
PORT=5000
JWT_SECRET=your_jwt_secret
```

### 4. Seed the database

```bash
npm run seed
```

### 5. Start the backend server

```bash
npm run dev
```

The backend runs at:

```text
http://localhost:5000
```

### 6. Configure and start the frontend

Open a new terminal:

```bash
cd client
npm install
npm run dev
```

Open the local URL displayed by Vite in your browser.

## Running Tests

From the server directory:

```bash
npm test
```

## Demo Credentials

**Patient**

- Email: `sweety@example.com`
- Password: `Sweety@123`

## Screenshots

Application screenshots are available in the `screenshots/` directory.

## Notes

- Blood glucose readings are validated between 40 and 600 mg/dL.
- Patients can record up to four readings per day using the available time slots.
- The application uses PostgreSQL for persistent storage.
- Authentication is implemented using JWT.

## Future Improvements

- Add notifications for abnormal glucose readings.
- Improve patient-doctor communication.
- Add more advanced analytics and reporting.
- Deploy the application to a cloud platform.

## Author

Kavyashree DM
