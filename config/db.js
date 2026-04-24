const mysql = require('mysql2/promise');

// Build the SSL configuration
// On Render, we want to force SSL for TiDB Cloud
let sslConfig = null;
if (process.env.DB_SSL === 'true' || process.env.NODE_ENV === 'production') {
    sslConfig = {
        rejectUnauthorized: false
    };
}

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'exam_seating',
    ssl: sslConfig,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

module.exports = pool;
