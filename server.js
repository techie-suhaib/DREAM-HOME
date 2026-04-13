// ============================================================
//  server.js  —  Entry point for the Exam Seating System
//  Run: node server.js  (or: npm run dev with nodemon)
// ============================================================

// Load environment variables from .env file FIRST
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');

const db = require('./config/db');       // database connection pool
const authRoutes = require('./routes/auth');   // /api/auth/*
const adminRoutes = require('./routes/admin');  // /api/admin/*
const studentRoutes = require('./routes/student');// /api/student/*

const app = express();
const PORT = process.env.PORT || 3000;

// ────────────────────────────────────────────
//  Global Middleware
// ────────────────────────────────────────────
app.use(express.json());          // parse JSON request bodies
app.use(express.urlencoded({ extended: false })); // parse form bodies
app.use(cookieParser());          // parse cookies (used for JWT)

// Logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} — ${res.statusCode} (${duration}ms)`);
  });
  next();
});

// Serve everything in /public as static files (HTML, CSS, JS, images)
app.use(express.static(path.join(__dirname, 'public')));

// Explicitly serve frontend scripts directly from the js/ directory 
app.get('/js/login.js', (req, res) => res.sendFile(path.join(__dirname, 'js', 'login.js')));
app.get('/js/feedback.js', (req, res) => res.sendFile(path.join(__dirname, 'js', 'feedback.js')));
app.get('/js/admin.js', (req, res) => res.sendFile(path.join(__dirname, 'js', 'admin.js')));
app.get('/js/student.js', (req, res) => res.sendFile(path.join(__dirname, 'js', 'student.js')));

// ────────────────────────────────────────────
//  API Routes
// ────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/student', studentRoutes);

// ────────────────────────────────────────────
//  Page Routes  — serve HTML files explicitly
//  This keeps navigation clean without .html extensions
// ────────────────────────────────────────────
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));
app.get('/student', (req, res) => res.sendFile(path.join(__dirname, 'public', 'student.html')));
app.get('/diagrams', (req, res) => res.sendFile(path.join(__dirname, 'public', 'diagrams.html')));
app.get('/project-diagrams', (req, res) => res.sendFile(path.join(__dirname, 'public', 'project-diagrams.html')));

// ────────────────────────────────────────────
//  404 Catch-all
// ────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ────────────────────────────────────────────
//  Global Error Handler
// ────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ success: false, message: 'Internal server error' });
});

// ────────────────────────────────────────────
//  Start Server — first test DB connection
// ────────────────────────────────────────────
db.getConnection()
  .then(conn => {
    conn.release(); // release immediately, just checking connectivity
    console.log(' Database connected successfully');
    app.listen(PORT, () => {
      console.log(`    Server running at http://localhost:${PORT}`);
      console.log(`    Admin login  →  username: Admin@pec   | password: admin5119`);
      console.log(`    Student login→  username: Student@pec     | password: student5119`);
    });
  })
  .catch(err => {
    console.error('❌  Database connection failed:', err.message);
    console.error('    Check your .env DB_* settings and make sure MySQL is running.');
    process.exit(1); // don't start if DB is down
  });
