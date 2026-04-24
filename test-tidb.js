require('dotenv').config();
const mysql = require('mysql2/promise');

async function testConnection() {
    console.log('🚀 Connecting to TiDB Cloud...');
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT),
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            ssl: { rejectUnauthorized: false }
        });
        console.log('✅ Success! TiDB Cloud is connected.');
        await connection.end();
    } catch (err) {
        console.error('❌ Connection failed:', err.message);
    }
}

testConnection();
