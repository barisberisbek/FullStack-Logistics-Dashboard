const router = require('express').Router();
const financialController = require('../controllers/financialController');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

// Admin only routes
router.get('/summary', authenticate, authorizeAdmin, financialController.getFinancialSummary);
router.post('/update', authenticate, authorizeAdmin, financialController.updateFinancials);
router.get('/history', authenticate, authorizeAdmin, financialController.getFinancialHistory);
router.get('/metrics', authenticate, authorizeAdmin, financialController.getMetrics);

module.exports = router;
