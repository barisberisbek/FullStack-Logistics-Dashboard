const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files for uploads
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/shipments', require('./routes/shipments'));
app.use('/api/admin/containers', require('./routes/containers'));
app.use('/api/admin/fleet', require('./routes/fleet'));
app.use('/api/admin/financial', require('./routes/financial'));
app.use('/api/admin/inventory', require('./routes/inventory'));
app.use('/api/admin/reports', require('./routes/reports'));

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        service: 'Transport Management System API',
        timestamp: new Date().toISOString()
    });
});

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Transport & Management System API',
        version: '1.0.0',
        documentation: '/api/docs',
        headquarters: 'Muğla, Turkey'
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    res.status(500).json({ 
        error: 'Something went wrong!',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════════╗
║   Transport & Management System Backend    ║
║         Head Office: Muğla, Turkey          ║
╠════════════════════════════════════════════╣
║  Server running on port ${PORT}                ║
║  API URL: http://localhost:${PORT}            ║
╚════════════════════════════════════════════╝
    `);
});
