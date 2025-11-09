const router = require('express').Router();
const fleetController = require('../controllers/fleetController');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

// Admin only routes
router.post('/calculate-expense', authenticate, authorizeAdmin, fleetController.calculateFleetExpense);
router.get('/', authenticate, authorizeAdmin, fleetController.getFleet);
router.put('/:id/status', authenticate, authorizeAdmin, fleetController.updateVehicleStatus);
router.post('/assign', authenticate, authorizeAdmin, fleetController.assignVehicleToShipment);
router.get('/expense-report', authenticate, authorizeAdmin, fleetController.getFleetExpenseReport);

module.exports = router;
