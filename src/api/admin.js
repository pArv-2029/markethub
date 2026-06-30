import api from './axios';

// Get a list of pending vendor applications
export const getPendingVendors = () => {
  return api.get('/admin/vendors/pending');
};

// Get a list of all vendors
export const getAllVendors = () => {
  return api.get('/admin/vendors');
};

// Approve a vendor application
export const approveVendor = (id) => {
  return api.put(`/admin/vendors/${id}/approve`);
};

// Reject a vendor application with a reason
export const rejectVendor = (id, reason) => {
  return api.put(`/admin/vendors/${id}/reject`, { reason });
};

// Get a list of all products across the platform
export const getAllProducts = () => {
  return api.get('/admin/products');
};

// Get a list of all orders across the platform.
// Optional params: { status, page, per_page } — forwarded as query strings.
export const getAllOrders = (params = {}) => {
  return api.get('/admin/orders', { params });
};

// Get platform-wide statistics for the admin dashboard
export const getPlatformStats = () => {
  return api.get('/admin/stats');
};

// Get commission details
export const getCommissions = () => {
  return api.get('/admin/commissions');
};
