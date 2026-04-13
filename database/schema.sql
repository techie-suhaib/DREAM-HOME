-- =============================================================
--  Exam Seating System — Database Schema + Sample Data
--  Restored to match application code (using 'id' as PK)
-- =============================================================

CREATE DATABASE IF NOT EXISTS exam_seating CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE exam_seating;

DROP TABLE IF EXISTS student_queries;
DROP TABLE IF EXISTS notices;
DROP TABLE IF EXISTS seat_assignments;
DROP TABLE IF EXISTS exams;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS rooms;
DROP TABLE IF EXISTS users;

-- ─────────────────────────────────────────────────────────────
-- TABLE: users
-- ─────────────────────────────────────────────────────────────
CREATE TABLE users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  username    VARCHAR(50)  NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  email       VARCHAR(100) UNIQUE,
  role        ENUM('admin', 'student') NOT NULL DEFAULT 'student',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────
-- TABLE: rooms
-- ─────────────────────────────────────────────────────────────
CREATE TABLE rooms (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  room_name   VARCHAR(100) NOT NULL UNIQUE,
  capacity    INT NOT NULL,
  floor       INT NOT NULL DEFAULT 1,
  building    VARCHAR(100) DEFAULT 'Main Block'
);

-- ─────────────────────────────────────────────────────────────
-- TABLE: students
-- ─────────────────────────────────────────────────────────────
CREATE TABLE students (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  register_number VARCHAR(20) NOT NULL UNIQUE,
  name            VARCHAR(100) NOT NULL,
  department      VARCHAR(100) NOT NULL,
  semester        INT NOT NULL
);

-- ─────────────────────────────────────────────────────────────
-- TABLE: exams
-- ─────────────────────────────────────────────────────────────
CREATE TABLE exams (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  subcode     VARCHAR(50)  NOT NULL,
  subject     VARCHAR(150) NOT NULL,
  exam_date   DATE NOT NULL,
  start_time  TIME NOT NULL,
  end_time    TIME NOT NULL,
  department  VARCHAR(100) NOT NULL,
  semester    INT NOT NULL
);

-- ─────────────────────────────────────────────────────────────
-- TABLE: seat_assignments
-- ─────────────────────────────────────────────────────────────
CREATE TABLE seat_assignments (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  student_id    INT NOT NULL,
  exam_id       INT NOT NULL,
  room_id       INT NOT NULL,
  seat_number   VARCHAR(10) NOT NULL,
  UNIQUE KEY unique_seat (exam_id, room_id, seat_number),
  UNIQUE KEY unique_student_exam (student_id, exam_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id)    REFERENCES exams(id)    ON DELETE CASCADE,
  FOREIGN KEY (room_id)    REFERENCES rooms(id)    ON DELETE CASCADE
);

-- ─────────────────────────────────────────────────────────────
-- TABLE: notices
-- ─────────────────────────────────────────────────────────────
CREATE TABLE notices (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  title       VARCHAR(200) NOT NULL,
  message     TEXT NOT NULL,
  priority    ENUM('normal', 'important', 'urgent') DEFAULT 'normal',
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────
-- TABLE: student_queries
-- ─────────────────────────────────────────────────────────────
CREATE TABLE student_queries (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(120)  NOT NULL,
  department   VARCHAR(100)  NOT NULL,
  email        VARCHAR(150)  NOT NULL,
  phone        VARCHAR(15)   NOT NULL,
  query_text   TEXT          NOT NULL,
  status       ENUM('pending','reviewed','resolved') DEFAULT 'pending',
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================
--  SAMPLE DATA
-- =============================================================

-- Admin user (password: admin5119)
INSERT INTO users (username, password, email, role) VALUES
  ('Admin@pec', '$2a$10$SFEp0YRwk8kPbmk7K0f5PeB9f3k8CWrcFsf5WYOr2CymMbF6RIX4K', 'admin@pec.edu', 'admin');

-- Student users (password: student5119)
INSERT INTO users (username, password, email, role) VALUES
  ('Student@pec', '$2a$10$5RmSvWXcfSJK7nnaKJB7qOUkQOR33P2BcrfdutH.OksXruPgYWwVS', 'student@pec.edu', 'student'),
  ('51192462101', '$2a$10$5RmSvWXcfSJK7nnaKJB7qOUkQOR33P2BcrfdutH.OksXruPgYWwVS', '101@pec.edu', 'student'),
  ('51192462102', '$2a$10$5RmSvWXcfSJK7nnaKJB7qOUkQOR33P2BcrfdutH.OksXruPgYWwVS', '102@pec.edu', 'student'),
  ('51192462103', '$2a$10$5RmSvWXcfSJK7nnaKJB7qOUkQOR33P2BcrfdutH.OksXruPgYWwVS', '103@pec.edu', 'student'),
  ('51192462104', '$2a$10$5RmSvWXcfSJK7nnaKJB7qOUkQOR33P2BcrfdutH.OksXruPgYWwVS', '104@pec.edu', 'student'),
  ('51192462105', '$2a$10$5RmSvWXcfSJK7nnaKJB7qOUkQOR33P2BcrfdutH.OksXruPgYWwVS', '105@pec.edu', 'student');

-- Rooms
INSERT INTO rooms (room_name, capacity, floor, building) VALUES
  ('Hall A',   40, 1, 'Main Block'),
  ('Hall B',   40, 1, 'Main Block'),
  ('Room 101', 30, 1, 'Science Block');

-- Students
INSERT INTO students (register_number, name, department, semester) VALUES
  ('51192462101', 'Alice Johnson',   'Computer Science', 4),
  ('51192462102', 'Bob Smith',       'Computer Science', 4),
  ('51192462103', 'Carol Williams',  'Electronics',      4),
  ('51192462104', 'David Brown',     'Electronics',      4),
  ('51192462105', 'Eva Martinez',    'Mechanical',       4);

-- Exams
INSERT INTO exams (subcode, subject, exam_date, start_time, end_time, department, semester) VALUES
  ('CS401', 'Data Structures & Algorithms', '2026-04-20', '09:00:00', '12:00:00', 'Computer Science', 4),
  ('EC401', 'Digital Electronics',          '2026-04-21', '09:00:00', '12:00:00', 'Electronics',      4),
  ('ME401', 'Thermodynamics',               '2026-04-22', '09:00:00', '12:00:00', 'Mechanical',       4);

-- Seat Assignments
INSERT INTO seat_assignments (student_id, exam_id, room_id, seat_number) VALUES
  (1, 1, 1, 'A01'),
  (2, 1, 1, 'A02'),
  (3, 2, 2, 'B01');

-- Notices
INSERT INTO notices (title, message, priority) VALUES
  ('Exam Hall Ticket Collection', 'Students must collect their hall tickets from the COE office before April 15, 2026.', 'important'),
  ('Seating Arrangement Published', 'The seating arrangement for the April 2026 exams has been published.', 'normal');
