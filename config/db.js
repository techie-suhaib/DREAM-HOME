// ============================================================
//  config/db.js  —  MySQL connection pool
//  Uses mysql2 which supports async/await and promises
// ============================================================

const mysql = require('mysql2/promise');

// Create a connection pool (much better than single connection —
// it reuses connections instead of opening a new one per query)
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'exam_seating',
    waitForConnections: true,   // queue requests when all connections are busy
    connectionLimit: 10,     // max simultaneous connections (fine for local)
    queueLimit: 0       // unlimited waiting queue
});

module.exports = pool;
