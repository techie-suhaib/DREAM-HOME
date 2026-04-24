// ============================================================
//  routes/admin.js  —  Admin-only CRUD endpoints
//  All routes here require: admin role JWT
//
//  Stats
//    GET  /api/admin/stats
//
//  Students
//    GET  /api/admin/students
//    POST /api/admin/students
//    DELETE /api/admin/students/:id
//
//  Rooms
//    GET  /api/admin/rooms
//    POST /api/admin/rooms
//    DELETE /api/admin/rooms/:id
//
//  Exams
//    GET  /api/admin/exams
//    POST /api/admin/exams
//    DELETE /api/admin/exams/:id
//
//  Seat Assignments
//    GET  /api/admin/assignments
//    POST /api/admin/assignments
//    DELETE /api/admin/assignments/:id
// ============================================================

const express = require('express');
const db = require('../config/db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Apply admin guard to every route in this file
router.use(requireAdmin);

// ── Database Migration: Ensure is_published column exists ──
(async function migrate() {
    try {
        await db.query('ALTER TABLE exams ADD COLUMN is_published TINYINT(1) DEFAULT 0');
        console.log('✅ Added is_published column to exams table');
    } catch (err) {
        // Ignore error if column already exists (ER_DUP_FIELDNAME)
    }
    try {
        // Ensure name column is optional or at least has a default to prevent bulk import crashes
        await db.query('ALTER TABLE students MODIFY COLUMN name VARCHAR(100) NULL');
        console.log('✅ Updated students table to make name column optional');
    } catch (err) {
        console.error('Migration error (students name):', err.message);
    }
})();

// ─────────────────────────────────────────────────────────
//  STATS  —  dashboard summary numbers
// ─────────────────────────────────────────────────────────
router.get('/stats', async (req, res) => {
    try {
        const [[{ students }]] = await db.query('SELECT COUNT(*) AS students FROM students');
        const [[{ rooms }]] = await db.query('SELECT COUNT(*) AS rooms    FROM rooms');
        const [[{ exams }]] = await db.query('SELECT COUNT(*) AS exams    FROM exams');
        const [[{ assigned }]] = await db.query('SELECT COUNT(*) AS assigned FROM seat_assignments');

        res.json({ success: true, stats: { students, rooms, exams, assigned } });
    } catch (err) {
        console.error('Stats error:', err.message);
        res.status(500).json({ success: false, message: 'Failed to load stats.' });
    }
});

// ─────────────────────────────────────────────────────────
//  STUDENTS
// ─────────────────────────────────────────────────────────

// List all students
router.get('/students', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT id, register_number, name, department, semester FROM students ORDER BY register_number'
        );
        res.json({ success: true, students: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// List distinct departments from students
router.get('/departments', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT DISTINCT department AS department_name FROM students ORDER BY department'
        );
        res.json({ success: true, departments: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// List student batches (Dept + Sem)
router.get('/student-batches', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT DISTINCT department, semester FROM students ORDER BY department, semester'
        );
        res.json({ success: true, batches: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Add a new student + create login account (username = register_number, password = student5119)
router.post('/students', async (req, res) => {
    const { register_number, name, department, semester } = req.body;

    if (!register_number || !department || !semester) {
        return res.status(400).json({ success: false, message: 'Register number, department, and semester are required.' });
    }

    const bcrypt = require('bcryptjs');
    const reg = register_number.trim().toUpperCase();

    try {
        const studentName = (name || reg).trim();
        const [result] = await db.query(
            'INSERT INTO students (register_number, name, department, semester) VALUES (?, ?, ?, ?)',
            [reg, studentName, department.trim(), Number(semester)]
        );

        // Also create a login account so the student can access the portal
        const hash = await bcrypt.hash('student5119', 10);
        await db.query(
            `INSERT INTO users (username, password, role) VALUES (?, ?, 'student')
             ON DUPLICATE KEY UPDATE id=id`,
            [reg, hash]
        );

        res.status(201).json({ success: true, message: 'Student added.', id: result.insertId });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: 'Register number already exists.' });
        }
        res.status(500).json({ success: false, message: err.message });
    }
});

// Update a student
router.put('/students/:id', async (req, res) => {
    const { register_number, name, department, semester } = req.body;
    if (!register_number || !department || !semester) {
        return res.status(400).json({ success: false, message: 'All fields are required.' });
    }
    try {
        await db.query(
            'UPDATE students SET register_number = ?, name = ?, department = ?, semester = ? WHERE id = ?',
            [register_number.trim().toUpperCase(), (name || register_number).trim(), department.trim(), Number(semester), req.params.id]
        );
        res.json({ success: true, message: 'Student updated.' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: 'Register number already exists.' });
        }
        res.status(500).json({ success: false, message: err.message });
    }
});

// Delete all students
router.delete('/students/all', async (req, res) => {
    try {
        await db.query('DELETE FROM students');
        // Delete all student login accounts (role=student) except the demo one
        await db.query('DELETE FROM users WHERE role = "student" AND username != "Student@pec"');
        res.json({ success: true, message: 'All students deleted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Delete all students in a department
router.delete('/students/department/:deptName', async (req, res) => {
    try {
        const dept = req.params.deptName;
        // Delete seat assignments first due to foreign key constraints if any (though usually ON DELETE CASCADE)
        await db.query('DELETE FROM seat_assignments WHERE student_id IN (SELECT id FROM students WHERE department = ?)', [dept]);
        
        // Delete student login accounts
        await db.query('DELETE FROM users WHERE role = "student" AND username IN (SELECT register_number FROM students WHERE department = ?)', [dept]);
        
        // Delete students
        await db.query('DELETE FROM students WHERE department = ?', [dept]);
        
        res.json({ success: true, message: `All students in ${dept} department deleted.` });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Delete a student
router.delete('/students/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM students WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Student deleted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─────────────────────────────────────────────────────────
//  ROOMS
// ─────────────────────────────────────────────────────────

router.get('/rooms', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM rooms ORDER BY room_name');
        res.json({ success: true, rooms: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/rooms', async (req, res) => {
    const { room_name, capacity, floor, building } = req.body;

    if (!room_name || !capacity) {
        return res.status(400).json({ success: false, message: 'room_name and capacity are required.' });
    }

    try {
        const [result] = await db.query(
            'INSERT INTO rooms (room_name, capacity, floor, building) VALUES (?, ?, ?, ?)',
            [room_name.trim(), Number(capacity), Number(floor) || 1, (building || 'Main Block').trim()]
        );
        res.status(201).json({ success: true, message: 'Room added.', id: result.insertId });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: 'Room name already exists.' });
        }
        res.status(500).json({ success: false, message: err.message });
    }
});

// Update a room
router.put('/rooms/:id', async (req, res) => {
    const { room_name, capacity, floor, building } = req.body;
    if (!room_name || !capacity) {
        return res.status(400).json({ success: false, message: 'room_name and capacity are required.' });
    }
    try {
        await db.query(
            'UPDATE rooms SET room_name = ?, capacity = ?, floor = ?, building = ? WHERE id = ?',
            [room_name.trim(), Number(capacity), Number(floor) || 1, (building || 'Main Block').trim(), req.params.id]
        );
        res.json({ success: true, message: 'Room updated.' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: 'Room name already exists.' });
        }
        res.status(500).json({ success: false, message: err.message });
    }
});

// Delete all rooms
router.delete('/rooms/all', async (req, res) => {
    try {
        await db.query('DELETE FROM rooms');
        res.json({ success: true, message: 'All rooms deleted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Delete a single room
router.delete('/rooms/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM rooms WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Room deleted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─────────────────────────────────────────────────────────
//  EXAMS
// ─────────────────────────────────────────────────────────

router.get('/exams', async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id, subcode, subject, DATE_FORMAT(exam_date,'%Y-%m-%d') AS exam_date,
              'FN' AS session, start_time, end_time, department, semester
       FROM exams ORDER BY exam_date, start_time`
        );
        res.json({ success: true, exams: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.post('/exams', async (req, res) => {
    const { subcode, subject, exam_date, start_time, end_time, department, semester } = req.body;

    if (!subcode || !subject || !exam_date || !start_time || !end_time || !department || !semester) {
        return res.status(400).json({ success: false, message: 'All exam fields are required.' });
    }

    try {
        const [result] = await db.query(
            'INSERT INTO exams (subcode, subject, exam_date, start_time, end_time, department, semester) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [subcode.trim(), subject.trim(), exam_date, start_time, end_time, department.trim(), Number(semester)]
        );
        res.status(201).json({ success: true, message: 'Exam added.', id: result.insertId });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ── Auto Generate Timetable (AI Simulation) ──
router.post('/auto-timetable', async (req, res) => {
  const { department, semester, start_date } = req.body;
  if (!department || !semester || !start_date) {
    return res.status(400).json({ success: false, message: 'Missing parameters.' });
  }

  try {
    const templates = {
      'Computer Science': ['Data Structures & Algorithms', 'Operating Systems', 'Computer Networks', 'Machine Learning', 'Compiler Design'],
      'Information Technology': ['Web Technologies', 'Software Engineering', 'Database Systems', 'Cloud Computing', 'Cryptography'],
      'Mech Engineering': ['Thermodynamics', 'Fluid Mechanics', 'Machine Design', 'Heat Transfer', 'Robotics']
    };

    const subjectsToSchedule = templates[department] || ['Core Paper 1', 'Core Paper 2', 'Core Paper 3', 'Elective 1', 'Elective 2'];
    const timeSlots = [['09:00', '12:00'], ['10:00', '13:00'], ['14:00', '17:00']];

    const nextDate = (dString, skipCount) => {
      let d = new Date(dString);
      d.setDate(d.getDate() + skipCount);
      if (d.getDay() === 0) d.setDate(d.getDate() + 1); // skip Sunday
      return d.toISOString().split('T')[0];
    };

    let currentDate = start_date;
    
    for (let i = 0; i < subjectsToSchedule.length; i++) {
      const subject = subjectsToSchedule[i];
      let subPrefix = 'XX';
      if (department === 'Computer Science') subPrefix = 'CS';
      else if (department === 'Information Technology') subPrefix = 'IT';
      else if (department === 'Mech Engineering') subPrefix = 'ME';

      const subcode = `${subPrefix}${semester}0${i+1}`;
      const slot = timeSlots[i % timeSlots.length];

      let examDateFormatted = new Date(currentDate);
      let dayStr = ('0' + examDateFormatted.getDate()).slice(-2);
      let monthStr = ('0' + (examDateFormatted.getMonth() + 1)).slice(-2);
      let yearStr = examDateFormatted.getFullYear();
      let dateString = `${yearStr}-${monthStr}-${dayStr}`;

      if (new Date(dateString).getDay() === 0) {
        currentDate = nextDate(currentDate, 1);
        let corrected = new Date(currentDate);
        dateString = `${corrected.getFullYear()}-${('0'+(corrected.getMonth()+1)).slice(-2)}-${('0'+corrected.getDate()).slice(-2)}`;
      }

      await db.query(
        'INSERT INTO exams (subcode, subject, exam_date, start_time, end_time, department, semester) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [subcode, subject, dateString, slot[0], slot[1], department, semester]
      );

      currentDate = nextDate(currentDate, 2);
    }

    res.json({ success: true, message: `Successfully generated timetable of ${subjectsToSchedule.length} exams!` });
  } catch (err) {
    console.error('Auto Timetable Error:', err);
    res.status(500).json({ success: false, message: 'Server error generating timetable.' });
  }
});

// Update an exam
router.put('/exams/:id', async (req, res) => {
    const { subcode, subject, exam_date, start_time, end_time, department, semester } = req.body;
    if (!subcode || !subject || !exam_date || !start_time || !end_time || !department || !semester) {
        return res.status(400).json({ success: false, message: 'All exam fields are required.' });
    }
    try {
        await db.query(
            'UPDATE exams SET subcode = ?, subject = ?, exam_date = ?, start_time = ?, end_time = ?, department = ?, semester = ? WHERE id = ?',
            [subcode.trim(), subject.trim(), exam_date, start_time, end_time, department.trim(), Number(semester), req.params.id]
        );
        res.json({ success: true, message: 'Exam updated.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Delete all exams
router.delete('/exams/all', async (req, res) => {
    try {
        await db.query('DELETE FROM exams');
        res.json({ success: true, message: 'All exams deleted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Delete a single exam
router.delete('/exams/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM exams WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Exam deleted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─────────────────────────────────────────────────────────
//  SEAT ASSIGNMENTS
// ─────────────────────────────────────────────────────────

// Get all assignments with joined names for readability
router.get('/assignments', async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT
         sa.id,
         sa.student_id,
         sa.exam_id,
         sa.room_id,
         s.register_number,
         e.subcode,
         e.subject,
         'FN'            AS session,
         DATE_FORMAT(e.exam_date, '%d %b %Y') AS exam_date,
         r.room_name,
         sa.seat_number
       FROM seat_assignments sa
       JOIN students s ON s.id = sa.student_id
       JOIN exams    e ON e.id  = sa.exam_id
       JOIN rooms    r ON r.id  = sa.room_id
       ORDER BY e.exam_date, r.room_name, CAST(sa.seat_number AS UNSIGNED)`
        );
        res.json({ success: true, assignments: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Assign a seat
router.post('/assignments', async (req, res) => {
    const { student_id, exam_id, room_id, seat_number } = req.body;

    if (!student_id || !exam_id || !room_id || !seat_number) {
        return res.status(400).json({ success: false, message: 'student_id, exam_id, room_id, and seat_number are required.' });
    }

    try {
        const [result] = await db.query(
            'INSERT INTO seat_assignments (student_id, exam_id, room_id, seat_number) VALUES (?, ?, ?, ?)',
            [student_id, exam_id, room_id, seat_number.trim()]
        );
        res.status(201).json({ success: true, message: 'Seat assigned.', id: result.insertId });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: 'That seat is already taken, or this student already has a seat for this exam.' });
        }
        res.status(500).json({ success: false, message: err.message });
    }
});

// Update an assignment (seat number or room)
router.put('/assignments/:id', async (req, res) => {
    const { student_id, exam_id, room_id, seat_number } = req.body;
    if (!student_id || !exam_id || !room_id || !seat_number) {
        return res.status(400).json({ success: false, message: 'student_id, exam_id, room_id and seat_number are required.' });
    }
    try {
        await db.query(
            'UPDATE seat_assignments SET student_id = ?, exam_id = ?, room_id = ?, seat_number = ? WHERE id = ?',
            [student_id, exam_id, room_id, seat_number.trim(), req.params.id]
        );
        res.json({ success: true, message: 'Assignment updated.' });
    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ success: false, message: 'That seat is already taken in this room for this exam.' });
        }
        res.status(500).json({ success: false, message: err.message });
    }
});

// Remove an assignment
router.delete('/assignments/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM seat_assignments WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Assignment removed.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Bulk delete assignments for a room
router.delete('/assignments/room/:roomName', async (req, res) => {
    try {
        await db.query(
            `DELETE FROM seat_assignments 
             WHERE room_id IN (SELECT id FROM rooms WHERE room_name = ?)`, 
            [req.params.roomName]
        );
        res.json({ success: true, message: `All assignments for Hall ${req.params.roomName} cleared.` });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});


// ─────────────────────────────────────────────────────────
//  BULK CSV IMPORT — POST /api/admin/bulk-import
//  Body: { students: [ {register_number, name, department, semester}, ... ] }
//  Parsed on frontend; server inserts and creates login accounts
// ─────────────────────────────────────────────────────────
router.post('/bulk-import', async (req, res) => {
    const { students } = req.body;

    if (!Array.isArray(students) || students.length === 0) {
        return res.status(400).json({ success: false, message: 'No student data provided.' });
    }

    const bcrypt = require('bcryptjs');
    let imported = 0, skipped = 0, errors = [];

    for (const s of students) {
        const reg = (s.register_number || '').trim().toUpperCase();
        const dept = (s.department || '').trim();
        const sem = Number(s.semester);
        const name = (s.name || reg).trim();

        if (!reg || !dept || !sem) {
            skipped++;
            continue;
        }

        try {
            // Insert into students table
            await db.query(
                'INSERT INTO students (register_number, name, department, semester) VALUES (?, ?, ?, ?)',
                [reg, name, dept, sem]
            );

            // Create a login account (username = register_number, password = student5119) if none exists
            const hash = await bcrypt.hash('student5119', 10);
            await db.query(
                `INSERT INTO users (username, password, role)
                 VALUES (?, ?, 'student')
                 ON DUPLICATE KEY UPDATE id=id`,
                [reg, hash]
            );
            imported++;
        } catch (err) {
            if (err.code === 'ER_DUP_ENTRY') {
                skipped++; // already exists
            } else {
                errors.push(`${reg}: ${err.message}`);
            }
        }
    }

    res.json({
        success: true,
        message: `✅ Imported ${imported} students. Skipped ${skipped} (already exist).`,
        imported, skipped,
        errors: errors.length ? errors : undefined
    });
});

// ─────────────────────────────────────────────────────────
//  AUTO-ASSIGN SEATS — POST /api/admin/auto-assign
//  Body: { exams, room_id }
//  Assigns seats sequentially (A01, A02 …) to all students
//  in the selected exams interleaving them.
// ─────────────────────────────────────────────────────────
router.post('/auto-assign', async (req, res) => {
    const { exams, room_id } = req.body;

    if (!exams || !Array.isArray(exams) || exams.length < 1 || !room_id) {
        return res.status(400).json({ success: false, message: 'Please select at least one exam and a valid room.' });
    }

    try {
        // Get room capacity
        const [[room]] = await db.query('SELECT capacity FROM rooms WHERE id = ?', [room_id]);
        if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });

        // Fetch students lacking seats for each exam
        const pools = [];
        // Find overall max seat in this room to continue numbering
        const [[{ maxSeat }]] = await db.query(
            `SELECT MAX(CAST(seat_number AS UNSIGNED)) AS maxSeat
             FROM seat_assignments WHERE room_id = ?`,
            [room_id]
        );
        let maxSeatInRoom = maxSeat || 0;

        for (const exId of exams) {
            // Get exam details to know which students to pull
            const [[examDetails]] = await db.query('SELECT department, semester FROM exams WHERE id = ?', [exId]);
            if (!examDetails) continue;

            // Fetch students who belong to this exam's dept/sem and don't have a seat for this exam yet
            const [examStudents] = await db.query(
                `SELECT s.id, ? AS exam_id, s.register_number FROM students s
                 WHERE s.department = ? AND s.semester = ?
                 AND s.id NOT IN (
                   SELECT student_id FROM seat_assignments WHERE exam_id = ?
                 )
                 ORDER BY s.register_number ASC`,
                [exId, examDetails.department, examDetails.semester, exId]
            );
            
            if (examStudents.length > 0) {
                pools.push(examStudents);
            }
        }

        if (pools.length === 0) {
            return res.json({
                success: true, assigned: 0,
                message: 'No eligible students found for the selected exams. Ensure students are uploaded and match the exam department/semester.'
            });
        }

        // --- Clear existing assignments for THIS room and THESE exams to prevent duplicates ---
        await db.query(
            'DELETE FROM seat_assignments WHERE room_id = ? AND exam_id IN (?)',
            [room_id, exams]
        );

        let seatNum = 1; 
        let currentPoolIdx = 0;
        let assigned = 0;
        let skipped = 0;

        // Total students to be assigned
        const totalToAssign = pools.reduce((acc, p) => acc + p.length, 0);

        while (assigned < totalToAssign) {
            if (seatNum > room.capacity) {
                skipped = totalToAssign - assigned;
                break; // Room full
            }

            // Find the next pool that still has students
            let attempts = 0;
            while (pools[currentPoolIdx].length === 0 && attempts < pools.length) {
                currentPoolIdx = (currentPoolIdx + 1) % pools.length;
                attempts++;
            }

            if (pools[currentPoolIdx].length > 0) {
                const student = pools[currentPoolIdx].shift();
                const seatLabel = String(seatNum);

                try {
                    await db.query(
                        'INSERT INTO seat_assignments (student_id, exam_id, room_id, seat_number) VALUES (?, ?, ?, ?)',
                        [student.id, student.exam_id, room_id, seatLabel]
                    );
                    assigned++;
                    seatNum++;
                } catch (err) {
                    if (err.code === 'ER_DUP_ENTRY') {
                        // Seat manually taken by an exam NOT in the current selection
                        seatNum++;
                        pools[currentPoolIdx].unshift(student); // Re-queue student
                        continue; 
                    } else {
                        throw err;
                    }
                }
                
                // Move to the next pool for strict interleaving
                currentPoolIdx = (currentPoolIdx + 1) % pools.length;
            } else {
                break; // No more students in any pool
            }
        }

        res.json({
            success: true,
            assigned,
            skipped,
            message: `✅ Auto-assigned ${assigned} seats interleaved. ${skipped ? skipped + ' students skipped (room full).' : ''}`
        });
    } catch (err) {
        console.error('Auto-assign error:', err);
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─────────────────────────────────────────────────────────
// COE Notice Board
router.post('/notices', async (req, res) => {
    const { title, message, priority } = req.body;
    if (!title || !message) return res.status(400).json({ success: false, message: 'Title and message are required.' });
    
    // Normalize priority to lowercase to match DB ENUM ('normal','important','urgent')
    const normalizedPriority = (priority || 'normal').toLowerCase();

    try {
        await db.query(`CREATE TABLE IF NOT EXISTS notices (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(200) NOT NULL,
            message TEXT NOT NULL,
            priority ENUM('normal','important','urgent') DEFAULT 'normal',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )`);
        const [result] = await db.query(
            'INSERT INTO notices (title, message, priority) VALUES (?, ?, ?)',
            [title.trim(), message.trim(), normalizedPriority]
        );
        res.status(201).json({ success: true, message: 'Notice posted.', id: result.insertId });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// Update a notice
router.put('/notices/:id', async (req, res) => {
    const { title, message, priority } = req.body;
    if (!title || !message) {
        return res.status(400).json({ success: false, message: 'Title and message are required.' });
    }
    try {
        await db.query(
            'UPDATE notices SET title = ?, message = ?, priority = ? WHERE id = ?',
            [title.trim(), message.trim(), priority || 'normal', req.params.id]
        );
        res.json({ success: true, message: 'Notice updated.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.delete('/notices/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM notices WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Notice deleted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});
// ─────────────────────────────────────────────────────────
//  STUDENT QUERIES — admin view & manage
// ─────────────────────────────────────────────────────────
router.get('/queries', async (req, res) => {
    try {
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
        const [rows] = await db.query('SELECT * FROM student_queries ORDER BY created_at DESC');
        res.json({ success: true, queries: rows });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.patch('/queries/:id', async (req, res) => {
    const { status } = req.body;
    if (!['pending', 'reviewed', 'resolved'].includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid status.' });
    }
    try {
        await db.query('UPDATE student_queries SET status = ? WHERE id = ?', [status, req.params.id]);
        res.json({ success: true, message: 'Status updated.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

router.delete('/queries/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM student_queries WHERE id = ?', [req.params.id]);
        res.json({ success: true, message: 'Query deleted.' });
    } catch (err) {
        res.status(500).json({ success: false, message: err.message });
    }
});

// ─────────────────────────────────────────────────────────
//  SETTINGS — Publish Seat Details
// ─────────────────────────────────────────────────────────
const fs = require('fs');
const path = require('path');
const configPath = path.join(__dirname, '../config/settings.json');

router.get('/settings/publish-seats', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT id FROM exams WHERE is_published = 1');
        const ids = rows.map(r => r.id);
        res.json({ success: true, publishedExams: ids });
    } catch (err) {
        res.json({ success: true, publishedExams: [] });
    }
});

router.post('/settings/publish-seats', async (req, res) => {
    try {
        const { publishedExams } = req.body;
        const ids = Array.isArray(publishedExams) ? publishedExams.map(Number) : [];
        
        // Reset all to 0
        await db.query('UPDATE exams SET is_published = 0');
        
        // Set specific IDs to 1
        if (ids.length > 0) {
            await db.query('UPDATE exams SET is_published = 1 WHERE id IN (?)', [ids]);
        }
        
        res.json({ success: true, message: 'Publish settings updated successfully.' });
    } catch (err) {
        console.error('Publish save error:', err);
        res.status(500).json({ success: false, message: 'Failed to update settings.' });
    }
});

module.exports = router;

