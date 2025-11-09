const router = require('express').Router();
const reportsController = require('../controllers/reportsController');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

// Admin only routes
router.get('/comprehensive', authenticate, authorizeAdmin, reportsController.generateComprehensiveReport);
router.get('/pdf', authenticate, authorizeAdmin, reportsController.generatePDFReport);
router.get('/analytics', authenticate, authorizeAdmin, reportsController.getAnalytics);

module.exports = router;
