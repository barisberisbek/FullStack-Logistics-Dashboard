const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const pool = new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'transport_management',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password'
});

async function initializeDatabase() {
    try {
        console.log('🚀 Initializing database...');
        
        // Read and execute schema
        const schemaPath = path.join(__dirname, 'schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf8');
        
        await pool.query(schema);
        console.log('✅ Database schema created successfully');
        
        // Update admin password with proper hash
        const hashedPassword = await bcrypt.hash('admin123', 10);
        await pool.query(
            'UPDATE users SET password = $1 WHERE username = $2',
            [hashedPassword, 'admin']
        );
        console.log('✅ Admin user created (email: admin@transport.com, password: admin123)');
        
        // Initialize current financial period
        const currentDate = new Date();
        const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        
        await pool.query(
            `INSERT INTO financial (period_start, period_end, total_revenue, total_expenses, fleet_expenses, other_expenses)
             VALUES ($1, $2, 0, 0, 0, 0)
             ON CONFLICT DO NOTHING`,
            [startOfMonth, endOfMonth]
        );
        console.log('✅ Financial period initialized');
        
        console.log('🎉 Database initialization complete!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Database initialization failed:', error);
        process.exit(1);
    }
}

initializeDatabase();
