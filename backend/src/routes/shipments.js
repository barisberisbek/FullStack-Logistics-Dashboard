const router = require('express').Router();
const shipmentsController = require('../controllers/shipmentsController');
const { authenticate, authorizeAdmin, authorizeCustomer } = require('../middleware/auth');

// Customer routes
router.post('/create', authenticate, authorizeCustomer, shipmentsController.createShipment);
router.post('/calculate-price', authenticate, authorizeCustomer, shipmentsController.calculatePrice);
router.get('/track/:orderId', shipmentsController.trackShipment); // Public tracking
router.get('/my-shipments', authenticate, authorizeCustomer, shipmentsController.getCustomerShipments);

// Admin routes
router.get('/all', authenticate, authorizeAdmin, shipmentsController.getAllShipments);
router.put('/:id/status', authenticate, authorizeAdmin, shipmentsController.updateShipmentStatus);

module.exports = router;
