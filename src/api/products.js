import api from './axios';

let categoriesCache = null;

// Get a list of all active categories (cached to avoid redundant fetches)
export const getCategories = async () => {
  if (categoriesCache) return categoriesCache;
  const res = await api.get('/products/categories');
  categoriesCache = res;
  return res;
};


// Get a list of products (with optional filters/pagination)
export const getProducts = (params) => {
  return api.get('/products', { params });
};

// Get details for a specific product
export const getProduct = (id) => {
  return api.get(`/products/${id}`);
};

// Create a new product (Vendor/Admin)
export const createProduct = (data) => {
  return api.post('/products', data);
};

// Update an existing product (Vendor/Admin)
export const updateProduct = (id, data) => {
  return api.put(`/products/${id}`, data);
};

// Delete a product (Vendor/Admin)
export const deleteProduct = (id) => {
  return api.delete(`/products/${id}`);
};

// Get reviews for a specific product
export const getProductReviews = (id) => {
  return api.get(`/products/${id}/reviews`);
};

// Add a review for a specific product
export const addReview = (id, data) => {
  return api.post(`/products/${id}/reviews`, data);
};
