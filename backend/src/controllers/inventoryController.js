const db = require('../config/database');

// Get inventory with low stock alerts as specified in documentation
const getInventory = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT * FROM inventory ORDER BY category`
        );
        
        const inventory = result.rows.map(item => {
            const quantity = parseFloat(item.quantity);
            const minStock = parseFloat(item.min_stock);
            
            // Critical Logic: Alert when quantity falls below min_stock
            const alert = item.status === 'Low' ? 
                `⚠️ ${item.category} blueberries stock running low — please restock.` : 
                null;
            
            return {
                id: item.id,
                category: item.category,
                quantity,
                minStock,
                status: item.status,
                statusIcon: item.status === 'OK' ? '✅' : '⚠️',
                remainingBeforeMin: Math.max(0, quantity - minStock),
                percentageOfMin: ((quantity / minStock) * 100).toFixed(2),
                lastUpdated: item.last_updated,
                alert
            };
        });
        
        // Collect all alerts
        const alerts = inventory.filter(item => item.alert).map(item => item.alert);
        
        res.json({
            inventory,
            alerts,
            summary: {
                totalCategories: inventory.length,
                okStatus: inventory.filter(i => i.status === 'OK').length,
                lowStatus: inventory.filter(i => i.status === 'Low').length,
                totalQuantity: inventory.reduce((sum, i) => sum + i.quantity, 0)
            }
        });
        
    } catch (error) {
        console.error('Get inventory error:', error);
        res.status(500).json({ error: 'Failed to fetch inventory' });
    }
};

const updateInventory = async (req, res) => {
    const { category, quantity, operation } = req.body;
    
    try {
        let query;
        let params;
        
        if (operation === 'add') {
            query = `UPDATE inventory 
                    SET quantity = quantity + $1, 
                        last_updated = CURRENT_TIMESTAMP 
                    WHERE LOWER(category) = LOWER($2)
                    RETURNING *`;
            params = [quantity, category];
        } else if (operation === 'subtract') {
            query = `UPDATE inventory 
                    SET quantity = GREATEST(quantity - $1, 0), 
                        last_updated = CURRENT_TIMESTAMP 
                    WHERE LOWER(category) = LOWER($2)
                    RETURNING *`;
            params = [quantity, category];
        } else if (operation === 'set') {
            query = `UPDATE inventory 
                    SET quantity = $1, 
                        last_updated = CURRENT_TIMESTAMP 
                    WHERE LOWER(category) = LOWER($2)
                    RETURNING *`;
            params = [quantity, category];
        } else {
            return res.status(400).json({ error: 'Invalid operation. Use: add, subtract, or set' });
        }
        
        const result = await db.query(query, params);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Inventory category not found' });
        }
        
        const updated = result.rows[0];
        
        // Check for low stock alert
        const alert = updated.status === 'Low' ? 
            `⚠️ ${updated.category} blueberries stock running low — please restock.` : 
            null;
        
        res.json({
            message: 'Inventory updated successfully',
            inventory: {
                category: updated.category,
                quantity: parseFloat(updated.quantity),
                minStock: parseFloat(updated.min_stock),
                status: updated.status,
                statusIcon: updated.status === 'OK' ? '✅' : '⚠️',
                lastUpdated: updated.last_updated
            },
            alert
        });
        
    } catch (error) {
        console.error('Update inventory error:', error);
        res.status(500).json({ error: 'Failed to update inventory' });
    }
};

const restockInventory = async (req, res) => {
    const { category, restockQuantity } = req.body;
    
    const client = await db.pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Add to inventory
        const inventoryResult = await client.query(
            `UPDATE inventory 
             SET quantity = quantity + $1, 
                 last_updated = CURRENT_TIMESTAMP 
             WHERE LOWER(category) = LOWER($2)
             RETURNING *`,
            [restockQuantity, category]
        );
        
        if (inventoryResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Inventory category not found' });
        }
        
        const updated = inventoryResult.rows[0];
        
        // Record as expense in financials
        const restockCost = restockQuantity * 10; // ₺10 per kg (example cost)
        await client.query(
            `UPDATE financial 
             SET other_expenses = other_expenses + $1,
                 total_expenses = total_expenses + $1
             WHERE period_start <= CURRENT_DATE AND period_end >= CURRENT_DATE`,
            [restockCost]
        );
        
        await client.query('COMMIT');
        
        res.json({
            message: 'Inventory restocked successfully',
            restock: {
                category: updated.category,
                addedQuantity: restockQuantity,
                newQuantity: parseFloat(updated.quantity),
                restockCost,
                status: updated.status,
                statusIcon: updated.status === 'OK' ? '✅' : '⚠️'
            }
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Restock inventory error:', error);
        res.status(500).json({ error: 'Failed to restock inventory' });
    } finally {
        client.release();
    }
};

const addInventoryCategory = async (req, res) => {
    const { category, initialQuantity, minStock } = req.body;
    
    try {
        const result = await db.query(
            `INSERT INTO inventory (category, quantity, min_stock)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [category, initialQuantity || 0, minStock || 1000]
        );
        
        const newItem = result.rows[0];
        
        res.status(201).json({
            message: 'Inventory category added successfully',
            inventory: {
                id: newItem.id,
                category: newItem.category,
                quantity: parseFloat(newItem.quantity),
                minStock: parseFloat(newItem.min_stock),
                status: newItem.status,
                statusIcon: newItem.status === 'OK' ? '✅' : '⚠️'
            }
        });
        
    } catch (error) {
        if (error.code === '23505') { // Unique violation
            return res.status(400).json({ error: 'Category already exists' });
        }
        console.error('Add inventory category error:', error);
        res.status(500).json({ error: 'Failed to add inventory category' });
    }
};

const getInventoryReport = async (req, res) => {
    try {
        // Get current inventory status
        const inventoryResult = await db.query('SELECT * FROM inventory ORDER BY category');
        
        // Get recent shipments affecting inventory
        const recentShipments = await db.query(
            `SELECT 
                product_category,
                COUNT(*) as shipment_count,
                SUM(weight) as total_weight_shipped
             FROM shipments
             WHERE order_date >= CURRENT_DATE - INTERVAL '30 days'
             GROUP BY product_category`
        );
        
        // Calculate inventory turnover and projections
        const report = inventoryResult.rows.map(item => {
            const shipped = recentShipments.rows.find(
                s => s.product_category.toLowerCase() === item.category.toLowerCase()
            );
            
            const monthlyUsage = shipped ? parseFloat(shipped.total_weight_shipped) : 0;
            const currentQuantity = parseFloat(item.quantity);
            const daysOfStock = monthlyUsage > 0 ? (currentQuantity / (monthlyUsage / 30)) : 999;
            
            return {
                category: item.category,
                currentQuantity,
                minStock: parseFloat(item.min_stock),
                status: item.status,
                statusIcon: item.status === 'OK' ? '✅' : '⚠️',
                monthlyUsage,
                daysOfStock: Math.round(daysOfStock),
                needsRestock: item.status === 'Low',
                recommendedRestock: Math.max(0, (parseFloat(item.min_stock) * 2) - currentQuantity)
            };
        });
        
        res.json({
            report,
            summary: {
                totalCategories: report.length,
                categoriesNeedingRestock: report.filter(r => r.needsRestock).length,
                totalInventoryValue: report.reduce((sum, r) => sum + (r.currentQuantity * 10), 0), // ₺10 per kg
                totalMonthlyUsage: report.reduce((sum, r) => sum + r.monthlyUsage, 0)
            }
        });
        
    } catch (error) {
        console.error('Get inventory report error:', error);
        res.status(500).json({ error: 'Failed to generate inventory report' });
    }
};

module.exports = {
    getInventory,
    updateInventory,
    restockInventory,
    addInventoryCategory,
    getInventoryReport
};
