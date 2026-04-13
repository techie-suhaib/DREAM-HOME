# 🎓 Exam Seating System

A production-quality, simple exam seating management system built with **Node.js**, **Express**, **MySQL**, and **Vanilla HTML/CSS/JS**.

---

## ✨ Features

| Feature | Details |
|---|---|
| 🔐 Secure Login | JWT stored in HttpOnly cookie (XSS-safe) |
| 👨‍💼 Admin Dashboard | Manage students, rooms, exams & seat assignments |
| 👨‍🎓 Student Dashboard | View personal seat assignments beautifully |
| 🔍 Public Seat Lookup | Search any roll number — no login needed |
| 🛡️ Role-based Access | Admins and students see different pages |
| 💾 MySQL Database | Clean schema with foreign keys |
| 📱 Responsive UI | Works on desktop and mobile |

---

## 🗂️ Project Structure

```
exam-portal/
├── server.js              # Express app entry point
├── package.json
├── .env                   # ⚠️ Configure your DB here
│
├── config/
│   └── db.js              # MySQL connection pool
│
├── middleware/
│   └── auth.js            # JWT verification, role guards
│
├── routes/
│   ├── auth.js            # POST /api/auth/login|logout, GET /api/auth/me
│   ├── admin.js           # All /api/admin/* CRUD routes (admin only)
│   └── student.js         # GET /api/student/my-seats|lookup
│
├── database/
│   └── schema.sql         # Schema + sample data (run once)
│
└── public/                # Static frontend (no build step needed)
    ├── index.html         # Login page + public seat lookup
    ├── admin.html         # Admin dashboard
    ├── student.html       # Student dashboard
    ├── css/
    │   └── style.css      # All styles (dark theme)
    └── js/
        ├── login.js
        ├── admin.js
        └── student.js
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v16 or newer
- [MySQL](https://dev.mysql.com/downloads/) 8.x running locally

---

### Step 1 — Set Up the Database

Open your MySQL client (MySQL Workbench, DBeaver, or command line) and run:

```bash
mysql -u root -p < database/schema.sql
```

This creates the `exam_seating` database, all tables, and loads sample data.

---

### Step 2 — Configure Environment

Edit the `.env` file and set your MySQL credentials:

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password   ← Change this
DB_NAME=exam_seating
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=8h
```

---

### Step 3 — Install Dependencies

```bash
npm install
```

---

### Step 4 — Start the Server

```bash
npm start
# or for auto-restart on file changes:
npm run dev
```

Open your browser at **http://localhost:3000**

---

## 🔑 Default Credentials

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| Student | `S001` | `student123` |
| Student | `S002` | `student123` |
| *(all students)* | `S001`–`S008` | `student123` |

---

## 📡 REST API Reference

### Auth

| Method | URL | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | None | Login, returns JWT cookie |
| `POST` | `/api/auth/logout` | None | Clears JWT cookie |
| `GET`  | `/api/auth/me` | Any | Returns current user |

### Student

| Method | URL | Auth | Description |
|---|---|---|---|
| `GET` | `/api/student/my-seats` | Student | Get own seat assignments |
| `GET` | `/api/student/lookup?roll=S001` | None | Public roll number lookup |

### Admin

| Method | URL | Auth | Description |
|---|---|---|---|
| `GET` | `/api/admin/stats` | Admin | Dashboard counts |
| `GET/POST` | `/api/admin/students` | Admin | List / add students |
| `DELETE` | `/api/admin/students/:id` | Admin | Remove student |
| `GET/POST` | `/api/admin/rooms` | Admin | List / add rooms |
| `DELETE` | `/api/admin/rooms/:id` | Admin | Remove room |
| `GET/POST` | `/api/admin/exams` | Admin | List / schedule exams |
| `DELETE` | `/api/admin/exams/:id` | Admin | Remove exam |
| `GET/POST` | `/api/admin/assignments` | Admin | List / assign seats |
| `DELETE` | `/api/admin/assignments/:id` | Admin | Remove assignment |

---

## 🛡️ Security Notes

- Passwords are hashed with **bcryptjs** (10 rounds)
- JWT stored in **HttpOnly + SameSite=Strict** cookie — not accessible to JavaScript
- Generic error messages prevent user enumeration on login
- SQL queries use **parameterised statements** (no SQL injection risk)
- Role-based middleware on every protected route

---

## 🏗️ Tech Stack

| Layer | Technology |
|---|---|
| Server | Node.js + Express |
| Database | MySQL 8 via mysql2 |
| Auth | JWT + bcryptjs |
| Frontend | Vanilla HTML + CSS + JS |
| Styling | Custom CSS (dark theme, no framework) |

---

## 📦 Dependencies

```json
"dependencies": {
  "bcryptjs":     "^2.4.3",   // Password hashing
  "cookie-parser":"^1.4.6",   // Cookie parsing for JWT
  "express":      "^4.18.2",  // Web framework
  "jsonwebtoken": "^9.0.2",   // JWT creation & verification
  "mysql2":       "^3.6.5"    // MySQL driver (promise-based)
}
```

No ORM, no bloat — just what's needed.

---

## 🧑‍💻 For Students / Learning

The code is intentionally straightforward:

- Each file has a clear, single responsibility
- Every non-obvious line has a comment explaining *why*, not just *what*
- No magic abstractions — you can trace exactly what happens from request to response
- SQL queries are written explicitly so you can learn from them

---

*Built as a learning project — simple, readable, and ready to extend.*
