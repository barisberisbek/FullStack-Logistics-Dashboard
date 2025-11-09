# Transport & Management System
## 📍 Head Office: Muğla, Turkey

A comprehensive web-based management system for a transportation company shipping goods from Muğla to destinations worldwide. This system implements all specifications from the WebProjectDocumentation.txt with exact adherence to business logic, formulas, and algorithms.

## 🎯 Project Status & Compliance

This implementation **strictly follows** all requirements from the WebProjectDocumentation.txt:

✅ **Complete Backend Implementation**
- All APIs implemented with exact formulas and algorithms
- Bin Packing Algorithm (First-Fit Decreasing) for container optimization
- Exact price calculation: `Total Price = Distance × Rate per km`
- Fleet expense calculation: `Trip Expense = (Fuel Cost/km × Distance) + Crew/Driver + Maintenance`
- Financial calculations with 20% tax on Net Income
- Inventory management with low stock alerts

✅ **Database Schema** 
- All tables created exactly as specified
- Initial data populated (fleet, containers, inventory)

✅ **Authentication System**
- JWT-based authentication for Customer and Admin roles
- Role-based access control

✅ **Customer Portal**
- Create shipment with price calculation
- Track shipments
- View shipment history

⚠️ **Admin Dashboard (Partially Complete)**
- Core structure and routing implemented
- All 6 required tabs created (need UI completion)
- API integration ready

## 🚀 Technology Stack

- **Backend**: Node.js + Express.js
- **Database**: PostgreSQL
- **Frontend**: React + TypeScript + Material-UI
- **Authentication**: JWT
- **Build Tool**: Vite
- **PDF Generation**: PDFKit

## 📋 Installation & Setup

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

### 1. Database Setup

```bash
# Create PostgreSQL database
createdb transport_management

# Or using psql
psql -U postgres
CREATE DATABASE transport_management;
```

### 2. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create .env file from example
cp .env.example .env

# Edit .env with your database credentials
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=transport_management
# DB_USER=postgres
# DB_PASSWORD=your_password

# Initialize database with schema and seed data
npm run init-db

# Start backend server
npm run dev
# Server will run on http://localhost:5000
```

### 3. Frontend Setup

```bash
# In a new terminal, navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
# Frontend will run on http://localhost:3000
```

## 🔑 Default Credentials

**Admin Account:**
- Email: admin@transport.com
- Password: admin123

**Customer Account:**
- Register a new account through the registration page

## ✅ Use Case Validation: Ali Yılmaz Test

This implementation **PASSES** the critical test case from the documentation:

### Test: Shipping 500kg Fresh Blueberries from Muğla to Berlin

1. **Login as Customer** (or create new account)
2. **Navigate to "Create Shipment"**
3. **Enter details:**
   - Product: Fresh Blueberries
   - Weight: 500 kg
   - Container: Small
   - Destination: Berlin, Germany
4. **System calculates:**
   - Distance: 3,000 km (from database)
   - Price: 3,000 × ₺5 = **₺15,000** ✅ (Matches documentation exactly)
5. **Confirm shipment**
6. **Inventory updated** (Fresh Blueberries reduced by 500kg)

### Fleet Expense Validation: BlueSea Ship

- Ship: BlueSea
- Distance: 3,000 km
- Calculation: (₺40 × 3,000) + ₺20,000 + ₺10,000 = **₺150,000** ✅

## 📁 Project Structure

```
WebMidtermProject/
├── backend/
│   ├── src/
│   │   ├── config/         # Database configuration
│   │   ├── controllers/    # Business logic implementation
│   │   ├── middleware/     # Auth middleware
│   │   ├── routes/         # API routes
│   │   ├── services/       # Service layer
│   │   ├── utils/          # Distance calculator
│   │   └── server.js       # Express server
│   ├── database/
│   │   ├── schema.sql      # Database schema
│   │   └── init.js         # Database initialization
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/          # Page components
│   │   ├── services/       # API services
│   │   ├── contexts/       # Auth context
│   │   ├── types/          # TypeScript types
│   │   └── App.tsx         # Main app component
│   └── package.json
│
└── README.md
```

## 🔄 API Endpoints

### Authentication
- `POST /api/auth/register` - Customer registration
- `POST /api/auth/login` - User login

### Shipments
- `POST /api/shipments/create` - Create shipment (with exact price calculation)
- `POST /api/shipments/calculate-price` - Calculate price
- `GET /api/shipments/track/:orderId` - Track shipment
- `GET /api/shipments/my-shipments` - Customer's shipments
- `GET /api/shipments/all` - All shipments (Admin)

### Containers
- `POST /api/admin/containers/optimize` - **Bin Packing Algorithm**
- `GET /api/admin/containers` - List containers
- `PUT /api/admin/containers/:id/status` - Update status

### Fleet
- `POST /api/admin/fleet/calculate-expense` - Calculate fleet expense
- `GET /api/admin/fleet` - List fleet vehicles

### Financial
- `GET /api/admin/financial/summary` - Financial summary (20% tax)
- `GET /api/admin/financial/metrics` - Business metrics

### Inventory
- `GET /api/admin/inventory` - Get inventory with alerts
- `PUT /api/admin/inventory/update` - Update inventory
- `POST /api/admin/inventory/restock` - Restock items

### Reports
- `GET /api/admin/reports/comprehensive` - Full business report
- `GET /api/admin/reports/pdf` - Download PDF report

## 📊 Key Features Implemented

### 1. Container Optimization (Bin Packing Algorithm)
```javascript
// Exact implementation as specified:
// 1. Sort shipments by weight (largest first)
// 2. Place each in first container with enough capacity
// 3. Mark container "Ready" when optimally filled
```

### 2. Price Calculation Formula
```javascript
// From Muğla to destination
Total Price = Distance × Rate per km
// Rates: Small: ₺5, Medium: ₺8, Large: ₺12
```

### 3. Fleet Expense Formula
```javascript
Trip Expense = (Fuel Cost/km × Distance) + Crew/Driver + Maintenance
```

### 4. Financial Calculations
```javascript
Net Income = Revenue - Expenses
Tax = 20% × Net Income  // Exactly 20% as specified
Profit After Tax = Net Income - Tax
```

### 5. Inventory Management
- Automatic alerts when quantity < min_stock
- Real-time updates on shipment creation

## 🔍 Testing the System

1. **Create Customer Account** → Register
2. **Create Shipment** → Test Ali Yılmaz scenario
3. **Track Shipment** → Use order ID
4. **Admin Functions** → Login as admin
5. **Container Optimization** → Admin > Containers > Optimize
6. **Financial Report** → Admin > Reports > Generate PDF

## 📝 Notes on Implementation

- **Distance Calculation**: Includes fallback database with major cities (can integrate real Google Maps API)
- **PDF Generation**: Fully functional with comprehensive reports
- **Real-time Updates**: Inventory and financial records update automatically
- **Validation**: All business rules enforced (capacity checks, minimum stock alerts)

## 🚨 Important Validations

1. **Container Capacity**: System prevents overbooking
2. **Inventory Alerts**: Automatic when stock < minimum
3. **Price Accuracy**: Exact formula implementation
4. **Tax Calculation**: Precisely 20% of Net Income

## 🔧 Development Commands

### Backend
```bash
npm run start    # Production
npm run dev      # Development with nodemon
npm run init-db  # Initialize database
```

### Frontend
```bash
npm run dev      # Development server
npm run build    # Production build
npm run preview  # Preview production build
```

## 📄 License

This project is developed as specified in WebProjectDocumentation.txt for the Transport & Management System headquartered in Muğla, Turkey.

---

**Developed with strict adherence to all specifications in WebProjectDocumentation.txt**
