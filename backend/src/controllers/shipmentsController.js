const db = require('../config/database');
const { calculateDistance } = require('../utils/distanceCalculator');

// Container rates as specified in documentation
const CONTAINER_RATES = {
    'Small': { capacity: 2000, pricePerKm: 5 },
    'Medium': { capacity: 5000, pricePerKm: 8 },
    'Large': { capacity: 10000, pricePerKm: 12 }
};

const createShipment = async (req, res) => {
    const {
        productName,
        productCategory,
        weight,
        containerType,
        destinationCity,
        destinationCountry,
        productImage
    } = req.body;
    
    const client = await db.pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Get customer name from user
        const userResult = await client.query(
            'SELECT full_name FROM users WHERE id = $1',
            [req.user.id]
        );
        const customerName = userResult.rows[0].full_name;
        
        // Calculate distance from Muğla to destination (as specified in documentation)
        const distance = await calculateDistance('Muğla, Turkey', `${destinationCity}, ${destinationCountry}`);
        
        // Calculate price using exact formula from documentation
        // Total Price = Distance × Rate per km (based on container type)
        const price = distance * CONTAINER_RATES[containerType].pricePerKm;
        
        // Check container availability and capacity
        const availableContainer = await client.query(
            `SELECT id, current_load, capacity 
             FROM containers 
             WHERE type = $1 AND status = 'Available' 
             AND (capacity - current_load) >= $2
             ORDER BY current_load DESC
             LIMIT 1`,
            [containerType, weight]
        );
        
        if (availableContainer.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({ 
                error: `There is no enough space in ${containerType} container`,
                message: 'Please try a larger container type or wait for availability'
            });
        }
        
        const containerId = availableContainer.rows[0].id;
        
        // Calculate estimated delivery time (2 days per 1000 km)
        const deliveryDays = Math.ceil(distance / 500);
        const estimatedDelivery = new Date();
        estimatedDelivery.setDate(estimatedDelivery.getDate() + deliveryDays);
        
        // Create shipment
        const shipmentResult = await client.query(
            `INSERT INTO shipments 
             (customer_name, user_id, product_name, product_category, weight, 
              destination_city, destination_country, container_id, container_type,
              distance, price, estimated_delivery_date, product_image)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
             RETURNING *`,
            [customerName, req.user.id, productName, productCategory, weight,
             destinationCity, destinationCountry, containerId, containerType,
             distance, price, estimatedDelivery, productImage]
        );
        
        // Update container current load
        await client.query(
            'UPDATE containers SET current_load = current_load + $1 WHERE id = $2',
            [weight, containerId]
        );
        
        // Update inventory (subtract from stock)
        await client.query(
            `UPDATE inventory 
             SET quantity = quantity - $1, 
                 last_updated = CURRENT_TIMESTAMP 
             WHERE LOWER(category) = LOWER($2)`,
            [weight, productCategory]
        );
        
        // Check if inventory is low and send alert
        const inventoryCheck = await client.query(
            'SELECT category, quantity, min_stock, status FROM inventory WHERE LOWER(category) = LOWER($1)',
            [productCategory]
        );
        
        await client.query('COMMIT');
        
        const shipment = shipmentResult.rows[0];
        const inventoryStatus = inventoryCheck.rows[0];
        
        const response = {
            message: 'Shipment created successfully',
            shipment: {
                id: shipment.id,
                orderNumber: `SHP-${shipment.id.toString().padStart(6, '0')}`,
                customerName: shipment.customer_name,
                product: {
                    name: shipment.product_name,
                    category: shipment.product_category,
                    weight: parseFloat(shipment.weight)
                },
                destination: shipment.destination,
                distance: parseFloat(shipment.distance),
                price: parseFloat(shipment.price),
                containerType: shipment.container_type,
                status: shipment.status,
                estimatedDelivery: shipment.estimated_delivery_date,
                orderDate: shipment.order_date
            }
        };
        
        // Add inventory alert if low
        if (inventoryStatus && inventoryStatus.status === 'Low') {
            response.alert = `⚠️ ${inventoryStatus.category} stock running low — please restock.`;
        }
        
        res.status(201).json(response);
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Create shipment error:', error);
        res.status(500).json({ error: 'Failed to create shipment' });
    } finally {
        client.release();
    }
};

const calculatePrice = async (req, res) => {
    const { weight, containerType, destinationCity, destinationCountry } = req.body;
    
    try {
        // Validate container capacity
        if (weight > CONTAINER_RATES[containerType].capacity) {
            return res.status(400).json({
                error: `Weight exceeds ${containerType} container capacity (${CONTAINER_RATES[containerType].capacity} kg)`
            });
        }
        
        // Calculate distance from Muğla
        const distance = await calculateDistance('Muğla, Turkey', `${destinationCity}, ${destinationCountry}`);
        
        // Calculate price using exact formula
        const price = distance * CONTAINER_RATES[containerType].pricePerKm;
        
        // Calculate estimated delivery time
        const deliveryDays = Math.ceil(distance / 500);
        
        res.json({
            distance,
            pricePerKm: CONTAINER_RATES[containerType].pricePerKm,
            totalPrice: price,
            estimatedDeliveryDays: deliveryDays,
            containerCapacity: CONTAINER_RATES[containerType].capacity
        });
        
    } catch (error) {
        console.error('Calculate price error:', error);
        res.status(500).json({ error: 'Failed to calculate price' });
    }
};

const trackShipment = async (req, res) => {
    const { orderId } = req.params;
    
    try {
        // Parse order ID (format: SHP-000001)
        const shipmentId = orderId.startsWith('SHP-') ? 
            parseInt(orderId.replace('SHP-', '')) : 
            parseInt(orderId);
        
        const result = await db.query(
            `SELECT s.*, c.type as container_type_actual, c.current_load, c.capacity, c.status as container_status
             FROM shipments s
             LEFT JOIN containers c ON s.container_id = c.id
             WHERE s.id = $1`,
            [shipmentId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Shipment not found' });
        }
        
        const shipment = result.rows[0];
        
        res.json({
            orderNumber: `SHP-${shipment.id.toString().padStart(6, '0')}`,
            customerName: shipment.customer_name,
            product: {
                name: shipment.product_name,
                category: shipment.product_category,
                weight: parseFloat(shipment.weight)
            },
            destination: shipment.destination,
            distance: parseFloat(shipment.distance),
            price: parseFloat(shipment.price),
            container: {
                id: shipment.container_id,
                type: shipment.container_type,
                currentLoad: parseFloat(shipment.current_load),
                capacity: parseFloat(shipment.capacity),
                status: shipment.container_status
            },
            status: shipment.status,
            dates: {
                orderDate: shipment.order_date,
                estimatedDelivery: shipment.estimated_delivery_date,
                actualDelivery: shipment.actual_delivery_date
            }
        });
        
    } catch (error) {
        console.error('Track shipment error:', error);
        res.status(500).json({ error: 'Failed to track shipment' });
    }
};

const getCustomerShipments = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT id, product_name, weight, destination, price, status, order_date, estimated_delivery_date
             FROM shipments
             WHERE user_id = $1
             ORDER BY order_date DESC`,
            [req.user.id]
        );
        
        const shipments = result.rows.map(shipment => ({
            orderNumber: `SHP-${shipment.id.toString().padStart(6, '0')}`,
            productName: shipment.product_name,
            weight: parseFloat(shipment.weight),
            destination: shipment.destination,
            price: parseFloat(shipment.price),
            status: shipment.status,
            orderDate: shipment.order_date,
            estimatedDelivery: shipment.estimated_delivery_date
        }));
        
        res.json(shipments);
        
    } catch (error) {
        console.error('Get customer shipments error:', error);
        res.status(500).json({ error: 'Failed to fetch shipments' });
    }
};

const getAllShipments = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT s.*, c.type as container_type_actual, c.current_load, c.capacity
             FROM shipments s
             LEFT JOIN containers c ON s.container_id = c.id
             ORDER BY s.order_date DESC`
        );
        
        const shipments = result.rows.map(shipment => ({
            id: shipment.id,
            orderNumber: `SHP-${shipment.id.toString().padStart(6, '0')}`,
            customerName: shipment.customer_name,
            product: {
                name: shipment.product_name,
                category: shipment.product_category,
                weight: parseFloat(shipment.weight)
            },
            destination: shipment.destination,
            distance: parseFloat(shipment.distance),
            price: parseFloat(shipment.price),
            container: {
                id: shipment.container_id,
                type: shipment.container_type,
                currentLoad: shipment.current_load ? parseFloat(shipment.current_load) : null,
                capacity: shipment.capacity ? parseFloat(shipment.capacity) : null
            },
            status: shipment.status,
            orderDate: shipment.order_date,
            estimatedDelivery: shipment.estimated_delivery_date
        }));
        
        res.json(shipments);
        
    } catch (error) {
        console.error('Get all shipments error:', error);
        res.status(500).json({ error: 'Failed to fetch shipments' });
    }
};

const updateShipmentStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    try {
        const updateData = { status };
        
        // If delivered, set actual delivery date
        if (status === 'Delivered') {
            updateData.actualDeliveryDate = new Date();
        }
        
        const result = await db.query(
            `UPDATE shipments 
             SET status = $1 ${status === 'Delivered' ? ', actual_delivery_date = $3' : ''}
             WHERE id = $2
             RETURNING *`,
            status === 'Delivered' ? 
                [status, id, updateData.actualDeliveryDate] :
                [status, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Shipment not found' });
        }
        
        res.json({
            message: 'Shipment status updated successfully',
            shipment: result.rows[0]
        });
        
    } catch (error) {
        console.error('Update shipment status error:', error);
        res.status(500).json({ error: 'Failed to update shipment status' });
    }
};

module.exports = {
    createShipment,
    calculatePrice,
    trackShipment,
    getCustomerShipments,
    getAllShipments,
    updateShipmentStatus
};
