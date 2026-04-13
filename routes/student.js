// ============================================================
//  routes/student.js  —  Student-facing API endpoints
//
//  GET  /api/student/my-seats    → all seat assignments for logged-in student
//  GET  /api/student/lookup?roll=S001  → public seat lookup by roll number
// ============================================================

const express = require('express');
const db = require('../config/db');
const { requireStudent } = require('../middleware/auth');
const fs = require('fs');
const path = require('path');
const configPath = path.join(__dirname, '../config/settings.json');

function getPublishedExams() {
    try {
        if (!fs.existsSync(configPath)) return [];
        const settings = JSON.parse(fs.readFileSync(configPath, 'utf8'));
        return settings.publishedExams || [];
    } catch(e) { return []; }
}

const router = express.Router();

// ────────────────────────────────────────────
//  GET /api/student/my-seats
//  Requires: student login
//  Returns all exams and seats for the logged-in student
// ────────────────────────────────────────────
router.get('/my-seats', requireStudent, async (req, res) => {
    try {
        const publishedExams = getPublishedExams();
        if (publishedExams.length === 0) {
            return res.json({ success: true, seats: [], message: 'Seat details for exams are currently confidential. Please check back later.' });
        }
        // req.user.username is the roll number for student accounts
        const rollNumber = req.user.username;

        const [rows] = await db.query(
            `SELECT
         s.register_number,
         s.department,
         s.semester,
         e.subcode,
         e.subject,
         DATE_FORMAT(e.exam_date,  '%d %b %Y')  AS exam_date,
         TIME_FORMAT(e.start_time, '%h:%i %p')  AS start_time,
         TIME_FORMAT(e.end_time,   '%h:%i %p')  AS end_time,
         r.room_name,
         r.floor,
         r.building,
         sa.seat_number
       FROM students s
       JOIN seat_assignments sa ON sa.student_id = s.id
       JOIN exams e             ON e.id = sa.exam_id
       JOIN rooms r             ON r.id = sa.room_id
       WHERE s.register_number = ? AND e.id IN (?)
       ORDER BY e.exam_date, e.start_time`,
            [rollNumber, publishedExams]
        );

        if (rows.length === 0) {
            return res.json({ success: true, seats: [], message: 'No seat assignments found for your account.' });
        }

        res.json({ success: true, student: { roll: rows[0].register_number, dept: rows[0].department }, seats: rows });

    } catch (err) {
        console.error('my-seats error:', err.message);
        res.status(500).json({ success: false, message: 'Failed to fetch seat information.' });
    }
});

// ────────────────────────────────────────────
//  GET /api/student/lookup?roll=S001
//  Public endpoint — no login required
//  Anyone can look up a roll number (useful for notice boards)
// ────────────────────────────────────────────
router.get('/lookup', async (req, res) => {
    const roll = (req.query.roll || '').trim().toUpperCase();

    if (!roll) {
        return res.status(400).json({ success: false, message: 'Roll number is required. Use ?roll=S001' });
    }

    try {
        const publishedExams = getPublishedExams();
        if (publishedExams.length === 0) {
            return res.status(403).json({ success: false, message: 'Seat details for exams are currently confidential. Please check back later.' });
        }
        const [rows] = await db.query(
            `SELECT
         s.register_number,
         s.department,
         s.semester,
         e.subcode,
         e.subject,
         DATE_FORMAT(e.exam_date,  '%d %b %Y')  AS exam_date,
         TIME_FORMAT(e.start_time, '%h:%i %p')  AS start_time,
         TIME_FORMAT(e.end_time,   '%h:%i %p')  AS end_time,
         r.room_name,
         r.floor,
         r.building,
         sa.seat_number
       FROM students s
       JOIN seat_assignments sa ON sa.student_id = s.id
       JOIN exams e             ON e.id = sa.exam_id
       JOIN rooms r             ON r.id = sa.room_id
       WHERE s.register_number = ? AND e.id IN (?)
       ORDER BY e.exam_date, e.start_time`,
            [roll, publishedExams]
        );

        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: `No seat assignments found for roll number "${roll}".` });
        }

        res.json({
            success: true,
            student: {
                roll: rows[0].register_number,
                department: rows[0].department,
                semester: rows[0].semester
            },
            seats: rows
        });

    } catch (err) {
        console.error('Lookup error:', err.message);
        res.status(500).json({ success: false, message: 'Failed to look up seat information.' });
    }
});

// ────────────────────────────────────────────
//  GET /api/student/stats  — public homepage tiles
//  Returns totals: students, exams, assignments
// ────────────────────────────────────────────
router.get('/stats', async (req, res) => {
    try {
        const [[{ students }]] = await db.query('SELECT COUNT(*) AS students FROM students');
        const [[{ exams }]] = await db.query('SELECT COUNT(*) AS exams    FROM exams');
        const [[{ assigned }]] = await db.query('SELECT COUNT(*) AS assigned FROM seat_assignments');
        res.json({ success: true, stats: { students, exams, assigned } });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ────────────────────────────────────────────
//  GET /api/student/exams  — public exam list for dropdown filter
// ────────────────────────────────────────────
router.get('/exams', async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id, subcode, subject, DATE_FORMAT(exam_date,'%d %b %Y') AS exam_date
       FROM exams ORDER BY exam_date, start_time`
        );
        res.json({ success: true, exams: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ────────────────────────────────────────────
//  GET /api/student/timetable  — public full timetable
// ────────────────────────────────────────────
router.get('/timetable', async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT 
                subcode,
                subject, 
                department, 
                semester, 
                DATE_FORMAT(exam_date, '%d %b %Y') AS exam_date, 
                TIME_FORMAT(start_time, '%h:%i %p') AS start_time, 
                TIME_FORMAT(end_time, '%h:%i %p') AS end_time 
             FROM exams 
             ORDER BY exams.exam_date, exams.start_time`
        );
        res.json({ success: true, timetable: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ────────────────────────────────────────────
//  GET /api/student/notices  — public notice board
// ────────────────────────────────────────────
router.get('/notices', async (req, res) => {
    try {
        await db.query(`CREATE TABLE IF NOT EXISTS notices (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(200) NOT NULL,
            message TEXT NOT NULL,
            priority ENUM('normal','important','urgent') DEFAULT 'normal',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`);
        const [rows] = await db.query(
            'SELECT * FROM notices ORDER BY created_at DESC LIMIT 10'
        );
        res.json({ success: true, notices: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ────────────────────────────────────────────
//  POST /api/student/feedback  — student query / feedback submission
//  Public endpoint — no login required
// ────────────────────────────────────────────
router.post('/feedback', async (req, res) => {
    const { name, department, email, phone, query } = req.body;

    if (!name || !department || !email || !phone || !query) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    try {
        // Ensure table exists (drops old schema if needed — safe for dev)
        await db.query(`
            CREATE TABLE IF NOT EXISTS student_queries (
                id           INT AUTO_INCREMENT PRIMARY KEY,
                name         VARCHAR(120)  NOT NULL,
                department   VARCHAR(100)  NOT NULL,
                email        VARCHAR(150)  NOT NULL,
                phone        VARCHAR(15)   NOT NULL,
                query_text   TEXT          NOT NULL,
                status       ENUM('pending','reviewed','resolved') DEFAULT 'pending',
                created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await db.query(
            'INSERT INTO student_queries (name, department, email, phone, query_text) VALUES (?, ?, ?, ?, ?)',
            [name.trim(), department.trim(), email.trim(), phone.trim(), query.trim()]
        );

        res.json({ success: true, message: 'Query submitted successfully.' });
    } catch (err) {
        console.error('Feedback submission error:', err.message);
        res.status(500).json({ success: false, message: 'Failed to save your query. Please try again.' });
    }
});

module.exports = router;

