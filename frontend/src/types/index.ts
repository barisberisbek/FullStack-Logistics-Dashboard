// Type definitions for Transport Management System

export interface User {
  id: number;
  username: string;
  email: string;
  fullName: string;
  role: 'Customer' | 'Admin';
}

export interface AuthResponse {
  message: string;
  user: User;
  token: string;
}

export interface Shipment {
  id?: number;
  orderNumber?: string;
  customerName: string;
  product: {
    name: string;
    category: string;
    weight: number;
  };
  destination: string;
  destinationCity?: string;
  destinationCountry?: string;
  distance: number;
  price: number;
  containerType: 'Small' | 'Medium' | 'Large';
  container?: {
    id: number;
    type: string;
    currentLoad: number;
    capacity: number;
    status: string;
  };
  status: 'Pending' | 'Ready' | 'In Transit' | 'Delivered' | 'Cancelled';
  orderDate?: string;
  estimatedDelivery?: string;
  actualDelivery?: string;
  productImage?: string;
}

export interface Container {
  id: number;
  type: 'Small' | 'Medium' | 'Large';
  capacity: number;
  currentLoad: number;
  remainingCapacity: number;
  utilizationRate: string;
  status: 'Available' | 'Ready' | 'In Transit' | 'Delivered';
  shipmentCount: number;
  totalShipmentWeight: number;
}

export interface Fleet {
  id: string;
  type: 'Ship' | 'Truck';
  name: string;
  capacity: number;
  fuelCostPerKm: number;
  crewCost: number;
  maintenance: number;
  totalBaseExpense: number;
  status: 'Available' | 'In Transit' | 'Maintenance';
  activeShipments: number;
}

export interface InventoryItem {
  id: number;
  category: string;
  quantity: number;
  minStock: number;
  status: 'OK' | 'Low';
  statusIcon: string;
  remainingBeforeMin: number;
  percentageOfMin: string;
  lastUpdated: string;
  alert?: string;
}

export interface FinancialSummary {
  period: {
    start: string;
    end: string;
  };
  revenue: {
    total: number;
    currency: string;
  };
  expenses: {
    fleet: number;
    other: number;
    total: number;
  };
  calculations: {
    netIncome: number;
    taxRate: string;
    tax: number;
    profitAfterTax: number;
  };
}

export interface ComprehensiveReport {
  generatedAt: string;
  period: {
    start: string;
    end: string;
  };
  financial: {
    totalRevenue: number;
    fleetExpense: number;
    otherExpenses: number;
    totalExpenses: number;
    netIncome: number;
    tax: number;
    profitAfterTax: number;
  };
  shipments: {
    total: number;
    delivered: number;
    inTransit: number;
    pending: number;
    totalDistance: number;
    avgDistance: number;
  };
  containers: {
    averageUtilization: string;
    totalContainers: number;
    readyContainers: number;
  };
  popularRoutes: Array<{
    destination: string;
    shipmentCount: number;
    revenue: number;
  }>;
  mostPopularRoute: string;
  inventory: {
    categories: Array<{
      category: string;
      quantity: number;
      minStock: number;
      status: string;
    }>;
    lowStockAlerts: string[];
  };
  productsSold: Array<{
    category: string;
    shipmentCount: number;
    totalWeight: number;
    revenue: number;
  }>;
}

export interface PriceCalculation {
  distance: number;
  pricePerKm: number;
  totalPrice: number;
  estimatedDeliveryDays: number;
  containerCapacity: number;
}

export interface ContainerOptimizationResult {
  message: string;
  totalShipments: number;
  optimizedShipments: number;
  failedOptimizations: number;
  results: Array<{
    shipmentId: number;
    containerId?: number;
    containerType?: string;
    weight?: number;
    newLoad?: number;
    capacity?: number;
    utilizationRate?: string;
    error?: string;
  }>;
  containerStats: Array<{
    type: string;
    count: number;
    averageUtilization: string;
    totalLoad: number;
    totalCapacity: number;
    remainingCapacity: number;
  }>;
}
