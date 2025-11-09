const db = require('../config/database');

// Fleet Expense Formula as specified in documentation:
// Trip Expense = (Fuel Cost/km × Distance) + Crew/Driver + Maintenance
const calculateFleetExpense = async (req, res) => {
    const { vehicleId, distance } = req.body;
    
    try {
        const result = await db.query(
            'SELECT * FROM fleet WHERE id = $1',
            [vehicleId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Vehicle not found' });
        }
        
        const vehicle = result.rows[0];
        
        // Apply exact formula from documentation
        const fuelCost = parseFloat(vehicle.fuel_cost_per_km) * distance;
        const crewCost = parseFloat(vehicle.crew_cost);
        const maintenanceCost = parseFloat(vehicle.maintenance);
        const totalExpense = fuelCost + crewCost + maintenanceCost;
        
        // Example from documentation validation:
        // Ship "BlueSea" travels 2,000 km
        // → Expense = (₺40 × 2,000) + ₺20,000 + ₺10,000 = ₺110,000
        
        res.json({
            vehicle: {
                id: vehicle.id,
                type: vehicle.type,
                name: vehicle.name,
                capacity: parseFloat(vehicle.capacity)
            },
            distance,
            calculation: {
                fuelCostPerKm: parseFloat(vehicle.fuel_cost_per_km),
                fuelCost: fuelCost,
                crewDriverCost: crewCost,
                maintenanceCost: maintenanceCost,
                totalExpense: totalExpense
            },
            formula: `(₺${vehicle.fuel_cost_per_km} × ${distance}km) + ₺${crewCost} + ₺${maintenanceCost} = ₺${totalExpense}`
        });
        
        // Update financial records
        await db.query(
            `UPDATE financial 
             SET fleet_expenses = fleet_expenses + $1,
                 total_expenses = total_expenses + $1
             WHERE period_start <= CURRENT_DATE AND period_end >= CURRENT_DATE`,
            [totalExpense]
        );
        
    } catch (error) {
        console.error('Calculate fleet expense error:', error);
        res.status(500).json({ error: 'Failed to calculate fleet expense' });
    }
};

const getFleet = async (req, res) => {
    try {
        const result = await db.query(
            `SELECT 
                f.*,
                COUNT(DISTINCT CASE WHEN s.status = 'In Transit' THEN s.id END) as active_shipments
             FROM fleet f
             LEFT JOIN shipments s ON 
                (f.type = 'Ship' AND s.status = 'In Transit' AND s.distance > 1000) OR
                (f.type = 'Truck' AND s.status = 'In Transit' AND s.distance <= 1000)
             GROUP BY f.id, f.type, f.name, f.capacity, f.fuel_cost_per_km, 
                      f.crew_cost, f.maintenance, f.total_expense, f.status, f.created_at
             ORDER BY f.type DESC, f.name`
        );
        
        const fleet = result.rows.map(vehicle => ({
            id: vehicle.id,
            type: vehicle.type,
            name: vehicle.name,
            capacity: parseFloat(vehicle.capacity),
            fuelCostPerKm: parseFloat(vehicle.fuel_cost_per_km),
            crewCost: parseFloat(vehicle.crew_cost),
            maintenance: parseFloat(vehicle.maintenance),
            totalBaseExpense: parseFloat(vehicle.total_expense),
            status: vehicle.status,
            activeShipments: parseInt(vehicle.active_shipments)
        }));
        
        // Separate ships and trucks as per documentation
        const ships = fleet.filter(v => v.type === 'Ship');
        const trucks = fleet.filter(v => v.type === 'Truck');
        
        res.json({
            totalVehicles: fleet.length,
            ships: {
                count: ships.length,
                vehicles: ships
            },
            trucks: {
                count: trucks.length,
                vehicles: trucks
            }
        });
        
    } catch (error) {
        console.error('Get fleet error:', error);
        res.status(500).json({ error: 'Failed to fetch fleet' });
    }
};

const updateVehicleStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    try {
        const result = await db.query(
            'UPDATE fleet SET status = $1 WHERE id = $2 RETURNING *',
            [status, id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Vehicle not found' });
        }
        
        res.json({
            message: 'Vehicle status updated successfully',
            vehicle: result.rows[0]
        });
        
    } catch (error) {
        console.error('Update vehicle status error:', error);
        res.status(500).json({ error: 'Failed to update vehicle status' });
    }
};

const assignVehicleToShipment = async (req, res) => {
    const { shipmentIds, vehicleId } = req.body;
    
    const client = await db.pool.connect();
    
    try {
        await client.query('BEGIN');
        
        // Get vehicle details
        const vehicleResult = await client.query(
            'SELECT * FROM fleet WHERE id = $1',
            [vehicleId]
        );
        
        if (vehicleResult.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Vehicle not found' });
        }
        
        const vehicle = vehicleResult.rows[0];
        
        // Get total weight of shipments
        const shipmentsResult = await client.query(
            'SELECT SUM(weight) as total_weight, MAX(distance) as max_distance FROM shipments WHERE id = ANY($1)',
            [shipmentIds]
        );
        
        const totalWeight = parseFloat(shipmentsResult.rows[0].total_weight);
        const maxDistance = parseFloat(shipmentsResult.rows[0].max_distance);
        
        if (totalWeight > parseFloat(vehicle.capacity)) {
            await client.query('ROLLBACK');
            return res.status(400).json({ 
                error: `Total weight (${totalWeight}kg) exceeds vehicle capacity (${vehicle.capacity}kg)` 
            });
        }
        
        // Calculate trip expense
        const fuelCost = parseFloat(vehicle.fuel_cost_per_km) * maxDistance;
        const totalExpense = fuelCost + parseFloat(vehicle.crew_cost) + parseFloat(vehicle.maintenance);
        
        // Update shipments status to "In Transit"
        await client.query(
            'UPDATE shipments SET status = $1 WHERE id = ANY($2)',
            ['In Transit', shipmentIds]
        );
        
        // Update vehicle status
        await client.query(
            'UPDATE fleet SET status = $1 WHERE id = $2',
            ['In Transit', vehicleId]
        );
        
        // Update financial records
        await client.query(
            `UPDATE financial 
             SET fleet_expenses = fleet_expenses + $1,
                 total_expenses = total_expenses + $1
             WHERE period_start <= CURRENT_DATE AND period_end >= CURRENT_DATE`,
            [totalExpense]
        );
        
        await client.query('COMMIT');
        
        res.json({
            message: 'Vehicle assigned successfully',
            assignment: {
                vehicle: {
                    id: vehicle.id,
                    name: vehicle.name,
                    type: vehicle.type
                },
                shipmentCount: shipmentIds.length,
                totalWeight,
                maxDistance,
                tripExpense: totalExpense
            }
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Assign vehicle error:', error);
        res.status(500).json({ error: 'Failed to assign vehicle' });
    } finally {
        client.release();
    }
};

const getFleetExpenseReport = async (req, res) => {
    try {
        // Get all fleet with their base expenses
        const fleetResult = await db.query('SELECT * FROM fleet ORDER BY type DESC, name');
        
        // Calculate sample trips (for demonstration)
        const sampleTrips = [];
        let totalFleetExpense = 0;
        
        for (const vehicle of fleetResult.rows) {
            // Example calculation for a standard trip
            const standardDistance = vehicle.type === 'Ship' ? 2000 : 200; // km
            const fuelCost = parseFloat(vehicle.fuel_cost_per_km) * standardDistance;
            const tripExpense = fuelCost + parseFloat(vehicle.crew_cost) + parseFloat(vehicle.maintenance);
            
            sampleTrips.push({
                vehicleId: vehicle.id,
                vehicleName: vehicle.name,
                vehicleType: vehicle.type,
                capacity: parseFloat(vehicle.capacity),
                standardDistance,
                fuelCostPerKm: parseFloat(vehicle.fuel_cost_per_km),
                fuelCost,
                crewCost: parseFloat(vehicle.crew_cost),
                maintenanceCost: parseFloat(vehicle.maintenance),
                totalTripExpense: tripExpense
            });
            
            totalFleetExpense += tripExpense;
        }
        
        res.json({
            fleetCount: fleetResult.rows.length,
            sampleTrips,
            totalFleetExpenseForSampleTrips: totalFleetExpense,
            note: 'These are calculated expenses for standard trip distances'
        });
        
    } catch (error) {
        console.error('Get fleet expense report error:', error);
        res.status(500).json({ error: 'Failed to generate fleet expense report' });
    }
};

module.exports = {
    calculateFleetExpense,
    getFleet,
    updateVehicleStatus,
    assignVehicleToShipment,
    getFleetExpenseReport
};
