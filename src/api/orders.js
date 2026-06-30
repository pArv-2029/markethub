import api from './axios';

// Place a new order
export const placeOrder = (data) => {
  return api.post('/orders', data);
};

// Get all orders for the logged-in customer
export const getMyOrders = () => {
  return api.get('/orders');
};

// Get details for a specific order
export const getOrderDetail = (id) => {
  return api.get(`/orders/${id}`);
};

// Get all orders associated with the logged-in vendor
export const getVendorOrders = () => {
  return api.get('/vendor/orders');
};

// Update the status of a specific order
export const updateOrderStatus = (id, status) => {
  return api.put(`/orders/${id}/status`, { status });
};
