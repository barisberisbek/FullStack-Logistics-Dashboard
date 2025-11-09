const db = require('../config/database');

// Financial Calculations as specified in documentation:
// Net Income = Revenue − Expenses
// Tax = 20% × Net Income
// Profit After Tax = Net Income − Tax

const getFinancialSummary = async (req, res) => {
    try {
        // Get current period or create one
        let financialResult = await db.query(
            `SELECT * FROM financial 
             WHERE period_start <= CURRENT_DATE AND period_end >= CURRENT_DATE
             ORDER BY id DESC LIMIT 1`
        );
        
        if (financialResult.rows.length === 0) {
            // Create new period
            const currentDate = new Date();
            const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
            const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
            
            await db.query(
                `INSERT INTO financial (period_start, period_end, total_revenue, total_expenses, fleet_expenses, other_expenses)
                 VALUES ($1, $2, 0, 0, 0, 0)`,
                [startOfMonth, endOfMonth]
            );
            
            financialResult = await db.query(
                `SELECT * FROM financial 
                 WHERE period_start <= CURRENT_DATE AND period_end >= CURRENT_DATE
                 ORDER BY id DESC LIMIT 1`
            );
        }
        
        const financial = financialResult.rows[0];
        
        // Calculate revenue from completed shipments
        const revenueResult = await db.query(
            `SELECT COALESCE(SUM(price), 0) as total_revenue
             FROM shipments 
             WHERE status = 'Delivered'
             AND order_date >= $1 AND order_date <= $2`,
            [financial.period_start, financial.period_end]
        );
        
        const totalRevenue = parseFloat(revenueResult.rows[0].total_revenue);
        
        // Update financial record with latest revenue
        await db.query(
            'UPDATE financial SET total_revenue = $1 WHERE id = $2',
            [totalRevenue, financial.id]
        );
        
        // Get fleet expense breakdown
        const fleetExpenseBreakdown = await db.query(
            `SELECT 
                type,
                COUNT(*) as vehicle_count,
                SUM(crew_cost + maintenance) as base_expense
             FROM fleet
             GROUP BY type`
        );
        
        // Calculate totals with exact formulas
        const totalExpenses = parseFloat(financial.fleet_expenses) + parseFloat(financial.other_expenses);
        const netIncome = totalRevenue - totalExpenses;
        const tax = netIncome > 0 ? netIncome * 0.20 : 0; // Exactly 20% as specified
        const profitAfterTax = netIncome - tax;
        
        // Example validation from documentation:
        // Revenue: ₺1,200,000
        // Total Fleet Expense: ₺253,300
        // Other Expenses: ₺80,000
        // Net Income: ₺866,700
        // Tax (20%): ₺173,340
        // Profit After Tax: ₺693,360
        
        res.json({
            period: {
                start: financial.period_start,
                end: financial.period_end
            },
            revenue: {
                total: totalRevenue,
                currency: '₺'
            },
            expenses: {
                fleet: parseFloat(financial.fleet_expenses),
                other: parseFloat(financial.other_expenses),
                total: totalExpenses,
                breakdown: fleetExpenseBreakdown.rows
            },
            calculations: {
                netIncome,
                taxRate: '20%',
                tax,
                profitAfterTax
            },
            summary: {
                totalRevenue,
                totalExpenses,
                netIncome,
                tax,
                profitAfterTax
            },
            formulas: {
                netIncome: 'Revenue - Expenses',
                tax: '20% × Net Income',
                profitAfterTax: 'Net Income - Tax'
            }
        });
        
    } catch (error) {
        console.error('Get financial summary error:', error);
        res.status(500).json({ error: 'Failed to fetch financial summary' });
    }
};

const updateFinancials = async (req, res) => {
    const { otherExpenses } = req.body;
    
    try {
        // Get current period
        const result = await db.query(
            `UPDATE financial 
             SET other_expenses = other_expenses + $1,
                 total_expenses = fleet_expenses + other_expenses + $1
             WHERE period_start <= CURRENT_DATE AND period_end >= CURRENT_DATE
             RETURNING *`,
            [otherExpenses]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'No active financial period found' });
        }
        
        res.json({
            message: 'Financial records updated successfully',
            financial: result.rows[0]
        });
        
    } catch (error) {
        console.error('Update financials error:', error);
        res.status(500).json({ error: 'Failed to update financials' });
    }
};

const getFinancialHistory = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT * FROM financial 
             ORDER BY period_start DESC
             LIMIT 12` // Last 12 periods
        );
        
        const history = result.rows.map(period => ({
            id: period.id,
            period: {
                start: period.period_start,
                end: period.period_end
            },
            revenue: parseFloat(period.total_revenue),
            expenses: parseFloat(period.total_expenses),
            fleetExpenses: parseFloat(period.fleet_expenses),
            otherExpenses: parseFloat(period.other_expenses),
            netIncome: parseFloat(period.net_income),
            tax: parseFloat(period.tax),
            profitAfterTax: parseFloat(period.profit_after_tax)
        }));
        
        // Calculate totals
        const totals = history.reduce((acc, period) => ({
            totalRevenue: acc.totalRevenue + period.revenue,
            totalExpenses: acc.totalExpenses + period.expenses,
            totalTax: acc.totalTax + period.tax,
            totalProfit: acc.totalProfit + period.profitAfterTax
        }), {
            totalRevenue: 0,
            totalExpenses: 0,
            totalTax: 0,
            totalProfit: 0
        });
        
        res.json({
            periods: history,
            totals,
            averages: {
                avgRevenue: totals.totalRevenue / history.length,
                avgExpenses: totals.totalExpenses / history.length,
                avgProfit: totals.totalProfit / history.length
            }
        });
        
    } catch (error) {
        console.error('Get financial history error:', error);
        res.status(500).json({ error: 'Failed to fetch financial history' });
    }
};

const getMetrics = async (req, res) => {
    try {
        // Get shipment metrics
        const shipmentMetrics = await db.query(
            `SELECT 
                COUNT(*) as total_shipments,
                COUNT(CASE WHEN status = 'Delivered' THEN 1 END) as delivered_shipments,
                COUNT(CASE WHEN status = 'Pending' THEN 1 END) as pending_shipments,
                COUNT(CASE WHEN status = 'In Transit' THEN 1 END) as in_transit_shipments,
                COALESCE(AVG(distance), 0) as avg_distance,
                COALESCE(SUM(distance), 0) as total_distance
             FROM shipments`
        );
        
        // Get container utilization
        const containerMetrics = await db.query(
            `SELECT 
                AVG(CASE WHEN capacity > 0 THEN (current_load::float / capacity::float * 100) ELSE 0 END) as avg_utilization
             FROM containers
             WHERE status IN ('Ready', 'In Transit')`
        );
        
        // Get popular routes
        const popularRoutes = await db.query(
            `SELECT 
                destination,
                COUNT(*) as shipment_count,
                SUM(price) as total_revenue
             FROM shipments
             GROUP BY destination
             ORDER BY shipment_count DESC
             LIMIT 5`
        );
        
        // Get product distribution
        const productDistribution = await db.query(
            `SELECT 
                product_category,
                COUNT(*) as shipment_count,
                SUM(weight) as total_weight
             FROM shipments
             GROUP BY product_category
             ORDER BY shipment_count DESC`
        );
        
        const metrics = shipmentMetrics.rows[0];
        
        res.json({
            shipments: {
                total: parseInt(metrics.total_shipments),
                delivered: parseInt(metrics.delivered_shipments),
                pending: parseInt(metrics.pending_shipments),
                inTransit: parseInt(metrics.in_transit_shipments)
            },
            distance: {
                average: parseFloat(metrics.avg_distance).toFixed(2),
                total: parseFloat(metrics.total_distance)
            },
            containerUtilization: parseFloat(containerMetrics.rows[0]?.avg_utilization || 0).toFixed(2) + '%',
            popularRoutes: popularRoutes.rows.map(route => ({
                destination: route.destination,
                shipmentCount: parseInt(route.shipment_count),
                totalRevenue: parseFloat(route.total_revenue)
            })),
            productDistribution: productDistribution.rows.map(product => ({
                category: product.product_category,
                shipmentCount: parseInt(product.shipment_count),
                totalWeight: parseFloat(product.total_weight)
            }))
        });
        
    } catch (error) {
        console.error('Get metrics error:', error);
        res.status(500).json({ error: 'Failed to fetch metrics' });
    }
};

module.exports = {
    getFinancialSummary,
    updateFinancials,
    getFinancialHistory,
    getMetrics
};
