const db = require('../config/database');

// Bin Packing Algorithm (First-Fit Decreasing) as specified in documentation
const optimizeContainers = async (req, res) => {
    const client = await db.pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Get all pending shipments
        const shipmentsResult = await client.query(
            `SELECT id, weight, container_type, destination 
             FROM shipments 
             WHERE status = 'Pending' 
             ORDER BY weight DESC` // Sort by weight (largest first) as per algorithm
        );
        
        const shipments = shipmentsResult.rows;
        
        if (shipments.length === 0) {
            await client.query('ROLLBACK');
            return res.json({ 
                message: 'No pending shipments to optimize',
                optimizedCount: 0
            });
        }
        
        // Get all available containers
        const containersResult = await client.query(
            `SELECT id, type, capacity, current_load 
             FROM containers 
             WHERE status IN ('Available', 'Ready')
             ORDER BY capacity DESC, current_load DESC`
        );
        
        const containers = containersResult.rows;
        
        if (containers.length === 0) {
            await client.query('ROLLBACK');
            return res.json({ 
                message: 'No containers available for optimization',
                optimizedCount: 0
            });
        }
        
        // First-Fit Decreasing Algorithm Implementation
        let optimizationResults = [];
        let totalOptimized = 0;
        
        for (const shipment of shipments) {
            const weight = parseFloat(shipment.weight);
            
            // Find first container with enough remaining capacity
            let containerFound = false;
            
            for (const container of containers) {
                const remainingCapacity = parseFloat(container.capacity) - parseFloat(container.current_load);
                
                // Check if container type matches or is larger than requested
                const containerTypeMatch = 
                    (shipment.container_type === 'Small' && ['Small', 'Medium', 'Large'].includes(container.type)) ||
                    (shipment.container_type === 'Medium' && ['Medium', 'Large'].includes(container.type)) ||
                    (shipment.container_type === 'Large' && container.type === 'Large');
                
                if (containerTypeMatch && remainingCapacity >= weight) {
                    // Assign shipment to this container
                    await client.query(
                        'UPDATE shipments SET container_id = $1 WHERE id = $2',
                        [container.id, shipment.id]
                    );
                    
                    // Update container's current load
                    container.current_load = parseFloat(container.current_load) + weight;
                    await client.query(
                        'UPDATE containers SET current_load = $1 WHERE id = $2',
                        [container.current_load, container.id]
                    );
                    
                    // Check if container should be marked as "Ready for Transport"
                    const utilizationRate = (container.current_load / parseFloat(container.capacity)) * 100;
                    if (utilizationRate >= 80) { // Mark as ready when 80% or more full
                        await client.query(
                            "UPDATE containers SET status = 'Ready' WHERE id = $1",
                            [container.id]
                        );
                        container.status = 'Ready';
                    }
                    
                    optimizationResults.push({
                        shipmentId: shipment.id,
                        containerId: container.id,
                        containerType: container.type,
                        weight: weight,
                        newLoad: container.current_load,
                        capacity: parseFloat(container.capacity),
                        utilizationRate: utilizationRate.toFixed(2)
                    });
                    
                    containerFound = true;
                    totalOptimized++;
                    break;
                }
            }
            
            if (!containerFound) {
                optimizationResults.push({
                    shipmentId: shipment.id,
                    error: `No suitable container found for ${weight}kg shipment`,
                    requestedType: shipment.container_type
                });
            }
        }
        
        // Update shipments that were successfully assigned to "Ready"
        await client.query(
            `UPDATE shipments 
             SET status = 'Ready' 
             WHERE container_id IS NOT NULL AND status = 'Pending'`
        );
        
        // Get final container stats
        const statsResult = await client.query(
            `SELECT 
                type,
                COUNT(*) as container_count,
                AVG((current_load::float / capacity::float) * 100) as avg_utilization,
                SUM(current_load) as total_load,
                SUM(capacity) as total_capacity
             FROM containers
             WHERE status IN ('Available', 'Ready')
             GROUP BY type`
        );
        
        await client.query('COMMIT');
        
        res.json({
            message: `Container optimization completed successfully`,
            totalShipments: shipments.length,
            optimizedShipments: totalOptimized,
            failedOptimizations: shipments.length - totalOptimized,
            results: optimizationResults,
            containerStats: statsResult.rows.map(stat => ({
                type: stat.type,
                count: parseInt(stat.container_count),
                averageUtilization: parseFloat(stat.avg_utilization).toFixed(2) + '%',
                totalLoad: parseFloat(stat.total_load),
                totalCapacity: parseFloat(stat.total_capacity),
                remainingCapacity: parseFloat(stat.total_capacity) - parseFloat(stat.total_load)
            }))
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Container optimization error:', error);
        res.status(500).json({ error: 'Failed to optimize containers' });
    } finally {
        client.release();
    }
};

const getContainers = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT 
                c.*,
                COUNT(s.id) as shipment_count,
                COALESCE(SUM(s.weight), 0) as total_shipment_weight
             FROM containers c
             LEFT JOIN shipments s ON c.id = s.container_id AND s.status != 'Cancelled'
             GROUP BY c.id
             ORDER BY c.type, c.id`
        );
        
        const containers = result.rows.map(container => ({
            id: container.id,
            type: container.type,
            capacity: parseFloat(container.capacity),
            currentLoad: parseFloat(container.current_load),
            remainingCapacity: parseFloat(container.capacity) - parseFloat(container.current_load),
            utilizationRate: ((parseFloat(container.current_load) / parseFloat(container.capacity)) * 100).toFixed(2),
            status: container.status,
            shipmentCount: parseInt(container.shipment_count),
            totalShipmentWeight: parseFloat(container.total_shipment_weight)
        }));
        
        res.json(containers);
        
    } catch (error) {
        console.error('Get containers error:', error);
        res.status(500).json({ error: 'Failed to fetch containers' });
    }
};

const updateContainerStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    try {
        const result = await db.query(
            'UPDATE containers SET status = $1 WHERE id = $2 RETURNING *',
            [status, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Container not found' });
        }
        
        // If container is delivered, update all its shipments
        if (status === 'Delivered') {
            await db.query(
                `UPDATE shipments 
                 SET status = 'Delivered', actual_delivery_date = CURRENT_TIMESTAMP
                 WHERE container_id = $1 AND status != 'Cancelled'`,
                [id]
            );
            
            // Reset container for reuse
            await db.query(
                `UPDATE containers 
                 SET current_load = 0, status = 'Available'
                 WHERE id = $1`,
                [id]
            );
        }
        
        res.json({
            message: 'Container status updated successfully',
            container: result.rows[0]
        });
        
    } catch (error) {
        console.error('Update container status error:', error);
        res.status(500).json({ error: 'Failed to update container status' });
    }
};

const addContainer = async (req, res) => {
    const { type, capacity } = req.body;
    
    try {
        const result = await db.query(
            `INSERT INTO containers (type, capacity, current_load, status)
             VALUES ($1, $2, 0, 'Available')
             RETURNING *`,
            [type, capacity || (type === 'Small' ? 2000 : type === 'Medium' ? 5000 : 10000)]
        );
        
        res.status(201).json({
            message: 'Container added successfully',
            container: result.rows[0]
        });
        
    } catch (error) {
        console.error('Add container error:', error);
        res.status(500).json({ error: 'Failed to add container' });
    }
};

module.exports = {
    optimizeContainers,
    getContainers,
    updateContainerStatus,
    addContainer
};
