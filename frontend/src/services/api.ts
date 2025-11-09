import axios from 'axios';
import type { 
  AuthResponse, 
  User, 
  Shipment, 
  Container, 
  Fleet, 
  InventoryItem, 
  FinancialSummary,
  ComprehensiveReport,
  PriceCalculation,
  ContainerOptimizationResult
} from '../types';

const API_BASE = '/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Authentication API
export const authAPI = {
  register: (data: { username: string; email: string; password: string; fullName: string }) =>
    api.post<AuthResponse>('/auth/register', data),
  
  login: (data: { email: string; password: string }) =>
    api.post<AuthResponse>('/auth/login', data),
  
  getProfile: () =>
    api.get<User>('/auth/profile'),
};

// Shipments API
export const shipmentsAPI = {
  create: (data: {
    productName: string;
    productCategory: string;
    weight: number;
    containerType: string;
    destinationCity: string;
    destinationCountry: string;
    productImage?: string;
  }) => api.post<{ message: string; shipment: Shipment; alert?: string }>('/shipments/create', data),
  
  calculatePrice: (data: {
    weight: number;
    containerType: string;
    destinationCity: string;
    destinationCountry: string;
  }) => api.post<PriceCalculation>('/shipments/calculate-price', data),
  
  track: (orderId: string) =>
    api.get<Shipment>(`/shipments/track/${orderId}`),
  
  getMyShipments: () =>
    api.get<Shipment[]>('/shipments/my-shipments'),
  
  getAllShipments: () =>
    api.get<Shipment[]>('/shipments/all'),
  
  updateStatus: (id: number, status: string) =>
    api.put(`/shipments/${id}/status`, { status }),
};

// Containers API
export const containersAPI = {
  optimize: () =>
    api.post<ContainerOptimizationResult>('/admin/containers/optimize'),
  
  getAll: () =>
    api.get<Container[]>('/admin/containers'),
  
  updateStatus: (id: number, status: string) =>
    api.put(`/admin/containers/${id}/status`, { status }),
  
  add: (data: { type: string; capacity?: number }) =>
    api.post('/admin/containers/add', data),
};

// Fleet API
export const fleetAPI = {
  calculateExpense: (data: { vehicleId: string; distance: number }) =>
    api.post('/admin/fleet/calculate-expense', data),
  
  getAll: () =>
    api.get<{ totalVehicles: number; ships: { count: number; vehicles: Fleet[] }; trucks: { count: number; vehicles: Fleet[] } }>('/admin/fleet'),
  
  updateStatus: (id: string, status: string) =>
    api.put(`/admin/fleet/${id}/status`, { status }),
  
  assign: (data: { shipmentIds: number[]; vehicleId: string }) =>
    api.post('/admin/fleet/assign', data),
  
  getExpenseReport: () =>
    api.get('/admin/fleet/expense-report'),
};

// Financial API
export const financialAPI = {
  getSummary: () =>
    api.get<FinancialSummary>('/admin/financial/summary'),
  
  update: (data: { otherExpenses: number }) =>
    api.post('/admin/financial/update', data),
  
  getHistory: () =>
    api.get('/admin/financial/history'),
  
  getMetrics: () =>
    api.get('/admin/financial/metrics'),
};

// Inventory API
export const inventoryAPI = {
  getAll: () =>
    api.get<{ inventory: InventoryItem[]; alerts: string[]; summary: any }>('/admin/inventory'),
  
  update: (data: { category: string; quantity: number; operation: 'add' | 'subtract' | 'set' }) =>
    api.put('/admin/inventory/update', data),
  
  restock: (data: { category: string; restockQuantity: number }) =>
    api.post('/admin/inventory/restock', data),
  
  addCategory: (data: { category: string; initialQuantity: number; minStock: number }) =>
    api.post('/admin/inventory/add-category', data),
  
  getReport: () =>
    api.get('/admin/inventory/report'),
};

// Reports API
export const reportsAPI = {
  getComprehensive: () =>
    api.get<ComprehensiveReport>('/admin/reports/comprehensive'),
  
  downloadPDF: () =>
    api.get('/admin/reports/pdf', { responseType: 'blob' }),
  
  getAnalytics: (range?: number) =>
    api.get('/admin/reports/analytics', { params: { range } }),
};

export default api;
