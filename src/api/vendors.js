import api from './axios';

// Apply to become a vendor
export const applyAsVendor = (data) => {
  return api.post('/vendors/apply', data);
};

// Get the current user's vendor status (and full vendor_profile in the response)
export const getVendorStatus = () => {
  return api.get('/vendors/status');
};

// Update the current vendor's editable profile fields
// Accepted fields: shop_name, shop_description, category,
//   bank_account_holder, bank_name, bank_account_number, bank_ifsc
export const updateVendorProfile = (data) => {
  return api.put('/vendors/me', data);
};

// Get all products belonging to the logged-in vendor
export const getVendorProducts = () => {
  return api.get('/vendor/products');
};

// Get statistics for the logged-in vendor
export const getVendorStats = () => {
  return api.get('/vendor/stats');
};
