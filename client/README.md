# Sweety – Blood Glucose Tracker

Sweety is a web-based blood glucose tracking application. Patients can record glucose readings and review daily and monthly reports, while doctors can review readings for patients assigned to them.

## Features

### Patient
- Register and log in securely.
- Record blood glucose readings in mg/dL for supported daily time slots.
- View, update, and delete readings.
- Browse readings with pagination and an optional date filter.
- View daily, month-to-date, and previous-month reports.
- Review monthly glucose trends.

### Doctor
- Log in with a doctor account.
- View patients assigned to the logged-in doctor, including their name, email, and assignment date.
- View readings for a selected assigned patient.
- Browse patient readings with pagination.
- Access is restricted to patients assigned to that doctor.

### Reading validation
- Glucose readings must be integer values between **40 and 600 mg/dL**.
- Supported time slots: `Morning`, `After breakfast`, `After lunch`, and `After dinner`.
- A patient can record at most one reading per time slot per date (up to four readings per day).
- Future reading dates are not allowed.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, Vite 8, JavaScript, Axios |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL |
| Authentication | JSON Web Tokens (JWT), bcrypt |
| Testing | Jest, Supertest |
| Development tools | Nodemon, Vite, Oxlint |

## Project Structure

```text
sweety-blood-glucose-tracker/
├── client/             # React + Vite frontend
└── server/             # Express API and PostgreSQL integration
```

The tree above is a high-level overview; consult the project folders for the complete structure.

## Prerequisites

- Node.js and npm
- PostgreSQL
- Git (optional)

## Setup

### 1. Clone or open the project

```bash
git clone <repository-url>
cd sweety-blood-glucose-tracker
```

If the project is already on your computer, open the project folder in VS Code.

### 2. Create the PostgreSQL database

Create a database named `sweety_db` in PostgreSQL.

### 3. Configure backend environment variables

Create a `.env` file inside the `server/` directory:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_postgres_password
DB_NAME=sweety_db

JWT_SECRET=replace_with_a_long_random_secret
```

Replace the placeholder values with your local PostgreSQL credentials and a strong random JWT secret. Do not commit `.env` files or real credentials to source control.

### 4. Install backend dependencies

```bash
cd server
npm install
```

### 5. Start the backend

Development mode:

```bash
npm run dev
```

Or run normally:

```bash
npm start
```

The API runs at `http://localhost:5000` by default. The root endpoint (`GET /`) returns an API status message. The server checks the database connection during startup.

### 6. Install frontend dependencies

In a separate terminal:

```bash
cd client
npm install
```

### 7. Start the frontend

```bash
npm run dev
```

Open the local URL displayed by Vite (commonly `http://localhost:5173`).

## API Overview

| Endpoint | Method | Purpose | Access |
|---|---|---|---|
| `/api/auth/register` | POST | Register a patient account | Public |
| `/api/auth/login` | POST | Log in and receive a JWT | Public |
| `/api/readings` | GET | List the logged-in patient's readings (pagination/date filter supported) | Authenticated patient |
| `/api/readings` | POST | Create a glucose reading | Authenticated patient |
| `/api/readings/:id` | PUT | Update a reading owned by the logged-in patient | Authenticated patient |
| `/api/readings/:id` | DELETE | Delete a reading owned by the logged-in patient | Authenticated patient |
| `/api/reports/daily?date=YYYY-MM-DD` | GET | Daily readings and summary statistics | Authenticated patient |
| `/api/reports/month-to-date?date=YYYY-MM-DD` | GET | Month-to-date readings and summary statistics | Authenticated patient |
| `/api/reports/previous-month` | GET | Previous calendar month's readings and summary statistics | Authenticated patient |
| `/api/doctor/patients` | GET | List patients assigned to the logged-in doctor | Authenticated doctor |
| `/api/doctor/patients/:patientId/readings` | GET | List readings for an assigned patient (pagination supported) | Authenticated doctor |

Protected endpoints require the token in the request header:

```http
Authorization: Bearer <your_jwt_token>
```

## Authentication and Access Control

- Passwords are hashed using bcrypt.
- JWTs are verified using the `JWT_SECRET` environment variable.
- Role-based middleware restricts endpoints to the permitted role.
- Patient reading operations are scoped to the logged-in patient.
- Doctors can only access reading data for patients assigned to them.

## Available Scripts

### Backend (`server/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the server with Nodemon |
| `npm start` | Start the server with Node.js |
| `npm test` | Run Jest tests |

### Frontend (`client/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Build the frontend for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run Oxlint |

## Screenshots

Add screenshots of the Patient Dashboard, Doctor Dashboard, charts, and reports.

```markdown
![Patient Dashboard](<path-to-patient-dashboard-screenshot>)
![Doctor Dashboard](<path-to-doctor-dashboard-screenshot>)
```

## Notes

- Use test accounts and non-production data while evaluating the application.
- Ensure PostgreSQL is running and the `sweety_db` database exists before starting the backend.
- Never publish real patient data, passwords, JWT secrets, or database credentials.

## License

The backend package is currently marked as `ISC`. Confirm the intended project-wide license before publishing.
## Notes

### Assumptions

- Each patient can record a maximum of four blood glucose readings per day.
- Readings are recorded using four time slots: Morning, After breakfast, After lunch, and After dinner.
- Blood glucose values must be between 40 and 600 mg/dL.
- Each time slot can have only one reading per patient per day.
- The application supports Patient and Doctor roles.
- Daily, current-month, and previous-month reports are provided to help patients monitor their glucose levels.
- The demo account is available for testing the application.

### Limitations

- The application is developed as an assignment project and is not intended to replace professional medical advice.
- The application does not provide automated medical diagnosis or treatment recommendations.
- The application currently supports basic glucose tracking and reporting features.
- The application requires a configured PostgreSQL database and backend server to run.

### Future Improvements

- Add email or SMS notifications for glucose readings outside the normal range.
- Improve report generation with downloadable PDF reports.
- Add more advanced charts and glucose trend analysis.
- Enhance the doctor dashboard with additional patient monitoring features.
- Deploy the application to a cloud platform for public access.
- Improve automated testing and application security.
