const router = require('express').Router();
const containersController = require('../controllers/containersController');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

// Admin only routes
router.post('/optimize', authenticate, authorizeAdmin, containersController.optimizeContainers);
router.get('/', authenticate, authorizeAdmin, containersController.getContainers);
router.put('/:id/status', authenticate, authorizeAdmin, containersController.updateContainerStatus);
router.post('/add', authenticate, authorizeAdmin, containersController.addContainer);

module.exports = router;
