require('dotenv').config({ path: require('path').join(__dirname, '.env') });
const mysql = require('mysql2/promise');
const fs = require('fs');

async function recreateDB() {
    try {
        const pool = mysql.createPool({
            host: process.env.DB_HOST,
            port: process.env.DB_PORT,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            multipleStatements: true
        });

        console.log('Dropping database...');
        await pool.query('DROP DATABASE IF EXISTS exam_seating;');
        console.log('Executing schema.sql...');

        const schema = fs.readFileSync(require('path').join(__dirname, 'database/schema.sql'), 'utf8');
        await pool.query(schema);

        console.log('Database successfully recreated!');
        process.exit(0);
    } catch (err) {
        console.error('Error recreating database:', err);
        process.exit(1);
    }
}

recreateDB();
