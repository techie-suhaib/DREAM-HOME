require('dotenv').config();
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function setup() {
    console.log('🚀 Connecting to TiDB Cloud...');
    
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        ssl: { rejectUnauthorized: false },
        multipleStatements: true
    });

    try {
        console.log('📖 Reading schema.sql...');
        const schemaPath = path.join(__dirname, 'database', 'schema.sql');
        let sql = fs.readFileSync(schemaPath, 'utf8');

        // Clean SQL (remove CREATE DATABASE/USE)
        console.log('🧹 Cleaning SQL...');
        sql = sql.replace(/CREATE DATABASE IF NOT EXISTS.*?;/gi, '');
        sql = sql.replace(/USE .*?;/gi, '');

        console.log('⏳ Executing SQL on TiDB (creating tables)...');
        await connection.query(sql);

        console.log('✅ Database setup complete! Your tables are ready.');
    } catch (err) {
        console.error('❌ Error during setup:', err.message);
    } finally {
        await connection.end();
    }
}

setup();
