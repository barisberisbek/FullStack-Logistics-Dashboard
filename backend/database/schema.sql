-- Transport Management System Database Schema
-- Strictly following WebProjectDocumentation.txt specifications

-- Drop existing tables if they exist
DROP TABLE IF EXISTS financial CASCADE;
DROP TABLE IF EXISTS inventory CASCADE;
DROP TABLE IF EXISTS shipments CASCADE;
DROP TABLE IF EXISTS containers CASCADE;
DROP TABLE IF EXISTS fleet CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users Table (for Customer and Admin roles)
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('Customer', 'Admin')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Fleet Table (3 Ships + 4 Trucks as specified)
CREATE TABLE fleet (
    id VARCHAR(10) PRIMARY KEY,
    type VARCHAR(20) NOT NULL CHECK (type IN ('Ship', 'Truck')),
    name VARCHAR(50) NOT NULL,
    capacity INTEGER NOT NULL,
    fuel_cost_per_km DECIMAL(10,2) NOT NULL,
    crew_cost DECIMAL(10,2) NOT NULL,
    maintenance DECIMAL(10,2) NOT NULL,
    total_expense DECIMAL(10,2) GENERATED ALWAYS AS (crew_cost + maintenance) STORED,
    status VARCHAR(20) DEFAULT 'Available' CHECK (status IN ('Available', 'In Transit', 'Maintenance')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Containers Table
CREATE TABLE containers (
    id SERIAL PRIMARY KEY,
    type VARCHAR(20) NOT NULL CHECK (type IN ('Small', 'Medium', 'Large')),
    capacity INTEGER NOT NULL,
    current_load INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'Available' CHECK (status IN ('Available', 'Ready', 'In Transit', 'Delivered')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Shipments Table
CREATE TABLE shipments (
    id SERIAL PRIMARY KEY,
    customer_name VARCHAR(255) NOT NULL,
    user_id INTEGER REFERENCES users(id),
    product_name VARCHAR(255) NOT NULL,
    product_category VARCHAR(100) NOT NULL,
    weight DECIMAL(10,2) NOT NULL,
    destination_city VARCHAR(255) NOT NULL,
    destination_country VARCHAR(255) NOT NULL,
    destination VARCHAR(500) GENERATED ALWAYS AS (destination_city || ', ' || destination_country) STORED,
    container_id INTEGER REFERENCES containers(id),
    container_type VARCHAR(20) NOT NULL,
    distance DECIMAL(10,2),
    price DECIMAL(10,2),
    status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Ready', 'In Transit', 'Delivered', 'Cancelled')),
    order_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    estimated_delivery_date TIMESTAMP,
    actual_delivery_date TIMESTAMP,
    product_image VARCHAR(500)
);

-- Inventory Table (for blueberries)
CREATE TABLE inventory (
    id SERIAL PRIMARY KEY,
    category VARCHAR(100) NOT NULL UNIQUE,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
    min_stock DECIMAL(10,2) NOT NULL,
    status VARCHAR(20) GENERATED ALWAYS AS (
        CASE 
            WHEN quantity >= min_stock THEN 'OK'
            ELSE 'Low'
        END
    ) STORED,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Financial Table
CREATE TABLE financial (
    id SERIAL PRIMARY KEY,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    total_revenue DECIMAL(15,2) DEFAULT 0,
    total_expenses DECIMAL(15,2) DEFAULT 0,
    fleet_expenses DECIMAL(15,2) DEFAULT 0,
    other_expenses DECIMAL(15,2) DEFAULT 0,
    net_income DECIMAL(15,2) GENERATED ALWAYS AS (total_revenue - total_expenses) STORED,
    tax DECIMAL(15,2) GENERATED ALWAYS AS (GREATEST((total_revenue - total_expenses) * 0.20, 0)) STORED,
    profit_after_tax DECIMAL(15,2) GENERATED ALWAYS AS (GREATEST((total_revenue - total_expenses) - ((total_revenue - total_expenses) * 0.20), 0)) STORED,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert initial fleet data (exactly as specified in documentation)
INSERT INTO fleet (id, type, name, capacity, fuel_cost_per_km, crew_cost, maintenance) VALUES
    ('S001', 'Ship', 'BlueSea', 100000, 40, 20000, 10000),
    ('S002', 'Ship', 'OceanStar', 120000, 50, 25000, 12000),
    ('S003', 'Ship', 'AegeanWind', 90000, 35, 18000, 8000),
    ('T001', 'Truck', 'RoadKing', 10000, 8, 3000, 2000),
    ('T002', 'Truck', 'FastMove', 12000, 9, 3500, 2500),
    ('T003', 'Truck', 'CargoPro', 9000, 7, 2800, 2000),
    ('T004', 'Truck', 'HeavyLoad', 15000, 10, 4000, 3000);

-- Insert initial container types
INSERT INTO containers (type, capacity, current_load, status) VALUES
    ('Small', 2000, 0, 'Available'),
    ('Small', 2000, 0, 'Available'),
    ('Medium', 5000, 0, 'Available'),
    ('Medium', 5000, 0, 'Available'),
    ('Large', 10000, 0, 'Available'),
    ('Large', 10000, 0, 'Available');

-- Insert initial inventory data (blueberry categories)
INSERT INTO inventory (category, quantity, min_stock) VALUES
    ('Fresh', 4500, 2000),
    ('Frozen', 1200, 1000),
    ('Organic', 8000, 2500);

-- Insert initial admin user (password will be hashed by application)
-- Default admin credentials: admin@transport.com / admin123
INSERT INTO users (username, email, password, full_name, role) VALUES
    ('admin', 'admin@transport.com', '$2a$10$YourHashedPasswordHere', 'System Administrator', 'Admin');

-- Create indexes for better performance
CREATE INDEX idx_shipments_status ON shipments(status);
CREATE INDEX idx_shipments_user_id ON shipments(user_id);
CREATE INDEX idx_containers_status ON containers(status);
CREATE INDEX idx_fleet_status ON fleet(status);

-- Create view for shipment summary
CREATE VIEW shipment_summary AS
SELECT 
    s.id,
    s.customer_name,
    s.product_name,
    s.weight,
    s.destination,
    s.container_type,
    s.price,
    s.status,
    s.order_date,
    c.type as actual_container_type,
    c.current_load,
    c.capacity
FROM shipments s
LEFT JOIN containers c ON s.container_id = c.id;
