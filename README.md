# Smart Attendance

A face‑recognition attendance system for classrooms. Admins register students
with a face scan, then mark attendance automatically through the webcam (or by
hand). Built with the MERN stack and `face-api.js`.

## Features

- **Admin auth** — register / login with JWT, protected routes.
- **Dashboard** — live totals: students, present today, absent, attendance rate.
- **Students** — add (with photo), list, delete, and register a face.
- **Register Face** — capture a face descriptor from the webcam.
- **Take Attendance** — recognise multiple faces live and mark them present,
  with a session log of who was marked.
- **Manual Entry** — mark Present / Absent / Leave for any date.
- **Records** — full history grouped by date, with filters, search and CSV export.

## Tech stack

- **Client:** React 19, React Router, Vite, axios, react-webcam, face-api.js
- **Server:** Express 5, MongoDB / Mongoose, JWT, multer, bcryptjs

## Project structure

```
server/   Express API (auth, students, attendance)
client/   React app (pages under src/components, shared API in src/lib/api.js)
```

## Getting started

### 1. Server

```bash
cd server
npm install
npm run dev          # starts on http://localhost:5000
```

Configure `server/.env`:

```
PORT=5000
JWT_SECRET=your-secret
MONGO_URI=your-mongodb-connection-string
```

### 2. Client

```bash
cd client
npm install
npm run dev          # starts on http://localhost:5173
```

Then open the client, register an admin account, add a few students, register
their faces, and start taking attendance.

> The face-recognition models are served from `client/public/models`.
> A webcam and a browser with camera permission are required.

## API overview

| Method | Endpoint                       | Purpose                          |
| ------ | ------------------------------ | -------------------------------- |
| POST   | `/api/auth/register`           | Create an admin                  |
| POST   | `/api/auth/login`              | Login, returns a JWT             |
| GET    | `/api/students`                | List students                    |
| POST   | `/api/students/add`            | Add a student                    |
| DELETE | `/api/students/:id`            | Delete a student                 |
| POST   | `/api/students/descriptor/:id` | Save a face descriptor           |
| POST   | `/api/students/uploads/:id`    | Upload a student photo           |
| POST   | `/api/attendance/mark`         | Mark one student present         |
| POST   | `/api/attendance/manual`       | Save manual attendance for a day |
| GET    | `/api/attendance`              | All attendance records           |
| GET    | `/api/attendance/date/:date`   | Attendance for a specific day    |

All endpoints except auth require an `Authorization: Bearer <token>` header,
which the client attaches automatically (see `client/src/lib/api.js`).
