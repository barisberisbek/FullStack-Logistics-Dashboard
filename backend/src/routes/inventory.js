const router = require('express').Router();
const inventoryController = require('../controllers/inventoryController');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

// Admin only routes
router.get('/', authenticate, authorizeAdmin, inventoryController.getInventory);
router.put('/update', authenticate, authorizeAdmin, inventoryController.updateInventory);
router.post('/restock', authenticate, authorizeAdmin, inventoryController.restockInventory);
router.post('/add-category', authenticate, authorizeAdmin, inventoryController.addInventoryCategory);
router.get('/report', authenticate, authorizeAdmin, inventoryController.getInventoryReport);

module.exports = router;
