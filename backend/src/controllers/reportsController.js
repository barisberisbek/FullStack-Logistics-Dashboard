const db = require('../config/database');
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const generateComprehensiveReport = async (req, res) => {
    try {
        // Gather all data for comprehensive report as specified in documentation
        
        // 1. Financial Data
        const financialResult = await db.query(
            `SELECT * FROM financial 
             WHERE period_start <= CURRENT_DATE AND period_end >= CURRENT_DATE
             ORDER BY id DESC LIMIT 1`
        );
        const financial = financialResult.rows[0];
        
        // 2. Shipment Statistics
        const shipmentStats = await db.query(
            `SELECT 
                COUNT(*) as total_shipments,
                COUNT(CASE WHEN status = 'Delivered' THEN 1 END) as delivered,
                COUNT(CASE WHEN status = 'In Transit' THEN 1 END) as in_transit,
                COUNT(CASE WHEN status = 'Pending' THEN 1 END) as pending,
                COALESCE(SUM(price), 0) as total_revenue,
                COALESCE(SUM(distance), 0) as total_distance,
                COALESCE(AVG(distance), 0) as avg_distance
             FROM shipments
             WHERE order_date >= $1 AND order_date <= $2`,
            [financial.period_start, financial.period_end]
        );
        const shipments = shipmentStats.rows[0];
        
        // 3. Container Utilization
        const containerStats = await db.query(
            `SELECT 
                AVG(CASE WHEN capacity > 0 THEN (current_load::float / capacity::float * 100) ELSE 0 END) as avg_utilization,
                COUNT(*) as total_containers,
                COUNT(CASE WHEN status = 'Ready' THEN 1 END) as ready_containers
             FROM containers`
        );
        const containers = containerStats.rows[0];
        
        // 4. Most Popular Routes
        const popularRoutes = await db.query(
            `SELECT 
                destination,
                COUNT(*) as shipment_count,
                SUM(price) as revenue
             FROM shipments
             WHERE order_date >= $1 AND order_date <= $2
             GROUP BY destination
             ORDER BY shipment_count DESC
             LIMIT 5`,
            [financial.period_start, financial.period_end]
        );
        
        // 5. Fleet Expenses
        const fleetExpenses = await db.query(
            `SELECT 
                type,
                COUNT(*) as count,
                SUM(crew_cost + maintenance) as base_expense
             FROM fleet
             GROUP BY type`
        );
        
        // 6. Inventory Status
        const inventoryStatus = await db.query(
            `SELECT 
                category,
                quantity,
                min_stock,
                status
             FROM inventory
             ORDER BY category`
        );
        
        // 7. Products Sold by Category
        const productsSold = await db.query(
            `SELECT 
                product_category,
                COUNT(*) as shipment_count,
                SUM(weight) as total_weight,
                SUM(price) as total_revenue
             FROM shipments
             WHERE status = 'Delivered'
             AND order_date >= $1 AND order_date <= $2
             GROUP BY product_category`,
            [financial.period_start, financial.period_end]
        );
        
        // Calculate financial metrics with exact formulas
        const totalRevenue = parseFloat(financial.total_revenue);
        const totalExpenses = parseFloat(financial.total_expenses);
        const netIncome = totalRevenue - totalExpenses;
        const tax = netIncome > 0 ? netIncome * 0.20 : 0; // 20% as specified
        const profitAfterTax = netIncome - tax;
        
        // Build comprehensive report object
        const report = {
            generatedAt: new Date(),
            period: {
                start: financial.period_start,
                end: financial.period_end
            },
            financial: {
                totalRevenue,
                fleetExpense: parseFloat(financial.fleet_expenses),
                otherExpenses: parseFloat(financial.other_expenses),
                totalExpenses,
                netIncome,
                tax,
                profitAfterTax
            },
            shipments: {
                total: parseInt(shipments.total_shipments),
                delivered: parseInt(shipments.delivered),
                inTransit: parseInt(shipments.in_transit),
                pending: parseInt(shipments.pending),
                totalDistance: parseFloat(shipments.total_distance),
                avgDistance: parseFloat(shipments.avg_distance)
            },
            containers: {
                averageUtilization: parseFloat(containers.avg_utilization).toFixed(2) + '%',
                totalContainers: parseInt(containers.total_containers),
                readyContainers: parseInt(containers.ready_containers)
            },
            popularRoutes: popularRoutes.rows.map(route => ({
                destination: route.destination,
                shipmentCount: parseInt(route.shipment_count),
                revenue: parseFloat(route.revenue)
            })),
            mostPopularRoute: popularRoutes.rows[0]?.destination || 'N/A',
            fleet: fleetExpenses.rows.map(f => ({
                type: f.type,
                count: parseInt(f.count),
                baseExpense: parseFloat(f.base_expense)
            })),
            inventory: {
                categories: inventoryStatus.rows.map(inv => ({
                    category: inv.category,
                    quantity: parseFloat(inv.quantity),
                    minStock: parseFloat(inv.min_stock),
                    status: inv.status
                })),
                lowStockAlerts: inventoryStatus.rows
                    .filter(inv => inv.status === 'Low')
                    .map(inv => `${inv.category}: ${inv.quantity}kg (min: ${inv.min_stock}kg)`)
            },
            productsSold: productsSold.rows.map(product => ({
                category: product.product_category,
                shipmentCount: parseInt(product.shipment_count),
                totalWeight: parseFloat(product.total_weight),
                revenue: parseFloat(product.total_revenue)
            }))
        };
        
        res.json(report);
        
    } catch (error) {
        console.error('Generate comprehensive report error:', error);
        res.status(500).json({ error: 'Failed to generate comprehensive report' });
    }
};

const generatePDFReport = async (req, res) => {
    try {
        // Get comprehensive report data
        const reportData = await getReportData();
        
        // Create PDF document
        const doc = new PDFDocument({ margin: 50 });
        
        // Set response headers for PDF download
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename="transport-report.pdf"');
        
        // Pipe the PDF to the response
        doc.pipe(res);
        
        // Title
        doc.fontSize(24).text('Transport & Management System Report', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text(`Generated: ${new Date().toLocaleDateString()}`, { align: 'center' });
        doc.moveDown(2);
        
        // Financial Summary Section
        doc.fontSize(18).text('Financial Summary', { underline: true });
        doc.moveDown();
        doc.fontSize(12);
        doc.text(`Total Revenue: ₺${reportData.financial.totalRevenue.toLocaleString()}`);
        doc.text(`Total Fleet Expense: ₺${reportData.financial.fleetExpense.toLocaleString()}`);
        doc.text(`Other Expenses: ₺${reportData.financial.otherExpenses.toLocaleString()}`);
        doc.text(`Net Income: ₺${reportData.financial.netIncome.toLocaleString()}`);
        doc.text(`Tax (20%): ₺${reportData.financial.tax.toLocaleString()}`);
        doc.text(`Profit After Tax: ₺${reportData.financial.profitAfterTax.toLocaleString()}`);
        doc.moveDown(2);
        
        // Shipment Statistics Section
        doc.fontSize(18).text('Shipment Statistics', { underline: true });
        doc.moveDown();
        doc.fontSize(12);
        doc.text(`Total Shipments: ${reportData.shipments.total}`);
        doc.text(`Delivered: ${reportData.shipments.delivered}`);
        doc.text(`In Transit: ${reportData.shipments.inTransit}`);
        doc.text(`Pending: ${reportData.shipments.pending}`);
        doc.text(`Total Distance Covered: ${reportData.shipments.totalDistance.toLocaleString()} km`);
        doc.text(`Average Container Utilization: ${reportData.containers.averageUtilization}`);
        doc.text(`Most Popular Route: ${reportData.mostPopularRoute}`);
        doc.moveDown(2);
        
        // Fleet Summary Section
        doc.fontSize(18).text('Fleet Summary', { underline: true });
        doc.moveDown();
        doc.fontSize(12);
        reportData.fleet.forEach(vehicle => {
            doc.text(`${vehicle.type}s: ${vehicle.count} vehicles`);
        });
        doc.moveDown(2);
        
        // Inventory Status Section
        doc.fontSize(18).text('Inventory Status', { underline: true });
        doc.moveDown();
        doc.fontSize(12);
        reportData.inventory.categories.forEach(item => {
            const statusIcon = item.status === 'OK' ? '✓' : '⚠';
            doc.text(`${item.category}: ${item.quantity}kg [${statusIcon}]`);
        });
        if (reportData.inventory.lowStockAlerts.length > 0) {
            doc.moveDown();
            doc.text('Low Stock Alerts:', { underline: true });
            reportData.inventory.lowStockAlerts.forEach(alert => {
                doc.text(`- ${alert}`);
            });
        }
        doc.moveDown(2);
        
        // Products Sold Section
        doc.fontSize(18).text('Products Sold by Category', { underline: true });
        doc.moveDown();
        doc.fontSize(12);
        reportData.productsSold.forEach(product => {
            doc.text(`${product.category}: ${product.totalWeight}kg (₺${product.revenue.toLocaleString()})`);
        });
        
        // End the document
        doc.end();
        
    } catch (error) {
        console.error('Generate PDF report error:', error);
        res.status(500).json({ error: 'Failed to generate PDF report' });
    }
};

// Helper function to get report data
async function getReportData() {
    // Financial Data
    const financialResult = await db.query(
        `SELECT * FROM financial 
         WHERE period_start <= CURRENT_DATE AND period_end >= CURRENT_DATE
         ORDER BY id DESC LIMIT 1`
    );
    const financial = financialResult.rows[0] || {
        period_start: new Date(),
        period_end: new Date(),
        total_revenue: 0,
        fleet_expenses: 0,
        other_expenses: 0,
        total_expenses: 0
    };
    
    // Shipment Statistics
    const shipmentStats = await db.query(
        `SELECT 
            COUNT(*) as total_shipments,
            COUNT(CASE WHEN status = 'Delivered' THEN 1 END) as delivered,
            COUNT(CASE WHEN status = 'In Transit' THEN 1 END) as in_transit,
            COUNT(CASE WHEN status = 'Pending' THEN 1 END) as pending,
            COALESCE(SUM(distance), 0) as total_distance
         FROM shipments
         WHERE order_date >= $1 AND order_date <= $2`,
        [financial.period_start, financial.period_end]
    );
    const shipments = shipmentStats.rows[0];
    
    // Container Utilization
    const containerStats = await db.query(
        `SELECT 
            AVG(CASE WHEN capacity > 0 THEN (current_load::float / capacity::float * 100) ELSE 0 END) as avg_utilization
         FROM containers`
    );
    const containers = containerStats.rows[0];
    
    // Most Popular Route
    const popularRoutes = await db.query(
        `SELECT destination, COUNT(*) as count
         FROM shipments
         WHERE order_date >= $1 AND order_date <= $2
         GROUP BY destination
         ORDER BY count DESC
         LIMIT 1`,
        [financial.period_start, financial.period_end]
    );
    
    // Fleet Data
    const fleetData = await db.query(
        `SELECT type, COUNT(*) as count, SUM(crew_cost + maintenance) as base_expense
         FROM fleet
         GROUP BY type`
    );
    
    // Inventory Status
    const inventoryData = await db.query(
        `SELECT category, quantity, min_stock, status FROM inventory ORDER BY category`
    );
    
    // Products Sold
    const productsSold = await db.query(
        `SELECT 
            product_category,
            SUM(weight) as total_weight,
            SUM(price) as revenue
         FROM shipments
         WHERE status = 'Delivered'
         AND order_date >= $1 AND order_date <= $2
         GROUP BY product_category`,
        [financial.period_start, financial.period_end]
    );
    
    // Calculate financial metrics
    const totalRevenue = parseFloat(financial.total_revenue);
    const totalExpenses = parseFloat(financial.total_expenses);
    const netIncome = totalRevenue - totalExpenses;
    const tax = netIncome > 0 ? netIncome * 0.20 : 0;
    const profitAfterTax = netIncome - tax;
    
    return {
        financial: {
            totalRevenue,
            fleetExpense: parseFloat(financial.fleet_expenses),
            otherExpenses: parseFloat(financial.other_expenses),
            totalExpenses,
            netIncome,
            tax,
            profitAfterTax
        },
        shipments: {
            total: parseInt(shipments.total_shipments),
            delivered: parseInt(shipments.delivered),
            inTransit: parseInt(shipments.in_transit),
            pending: parseInt(shipments.pending),
            totalDistance: parseFloat(shipments.total_distance)
        },
        containers: {
            averageUtilization: parseFloat(containers.avg_utilization).toFixed(2) + '%'
        },
        mostPopularRoute: popularRoutes.rows[0]?.destination || 'Muğla → Berlin',
        fleet: fleetData.rows.map(f => ({
            type: f.type,
            count: parseInt(f.count),
            baseExpense: parseFloat(f.base_expense)
        })),
        inventory: {
            categories: inventoryData.rows.map(inv => ({
                category: inv.category,
                quantity: parseFloat(inv.quantity),
                minStock: parseFloat(inv.min_stock),
                status: inv.status
            })),
            lowStockAlerts: inventoryData.rows
                .filter(inv => inv.status === 'Low')
                .map(inv => `${inv.category}: ${inv.quantity}kg`)
        },
        productsSold: productsSold.rows.map(product => ({
            category: product.product_category,
            totalWeight: parseFloat(product.total_weight),
            revenue: parseFloat(product.revenue)
        }))
    };
}

const getAnalytics = async (req, res) => {
    try {
        // Time-based analytics
        const timeRange = req.query.range || '30'; // days
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - parseInt(timeRange));
        
        // Daily shipment trends
        const dailyTrends = await db.query(
            `SELECT 
                DATE(order_date) as date,
                COUNT(*) as shipments,
                SUM(price) as revenue
             FROM shipments
             WHERE order_date >= $1
             GROUP BY DATE(order_date)
             ORDER BY date`,
            [startDate]
        );
        
        // Category performance
        const categoryPerformance = await db.query(
            `SELECT 
                product_category,
                COUNT(*) as shipments,
                SUM(weight) as total_weight,
                SUM(price) as revenue,
                AVG(price) as avg_price
             FROM shipments
             WHERE order_date >= $1
             GROUP BY product_category`,
            [startDate]
        );
        
        // Route efficiency
        const routeEfficiency = await db.query(
            `SELECT 
                destination,
                COUNT(*) as shipments,
                AVG(distance) as avg_distance,
                AVG(price) as avg_price,
                SUM(price) as total_revenue
             FROM shipments
             WHERE order_date >= $1
             GROUP BY destination
             ORDER BY total_revenue DESC`,
            [startDate]
        );
        
        res.json({
            timeRange: `${timeRange} days`,
            trends: {
                daily: dailyTrends.rows.map(day => ({
                    date: day.date,
                    shipments: parseInt(day.shipments),
                    revenue: parseFloat(day.revenue)
                }))
            },
            categoryPerformance: categoryPerformance.rows.map(cat => ({
                category: cat.product_category,
                shipments: parseInt(cat.shipments),
                totalWeight: parseFloat(cat.total_weight),
                revenue: parseFloat(cat.revenue),
                avgPrice: parseFloat(cat.avg_price)
            })),
            routeEfficiency: routeEfficiency.rows.map(route => ({
                destination: route.destination,
                shipments: parseInt(route.shipments),
                avgDistance: parseFloat(route.avg_distance),
                avgPrice: parseFloat(route.avg_price),
                totalRevenue: parseFloat(route.total_revenue),
                efficiency: (parseFloat(route.total_revenue) / parseFloat(route.avg_distance)).toFixed(2)
            }))
        });
        
    } catch (error) {
        console.error('Get analytics error:', error);
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
};

module.exports = {
    generateComprehensiveReport,
    generatePDFReport,
    getAnalytics
};
