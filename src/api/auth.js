import api from './axios';

// Register a new user
export const registerUser = (data) => {
  return api.post('/auth/register', data);
};

// Log in an existing user
export const loginUser = (data) => {
  return api.post('/auth/login', data);
};

// Log out the current user
export const logoutUser = (data) => {
  return api.post('/auth/logout', data);
};

// Refresh the authentication token
export const refreshToken = (data) => {
  return api.post('/auth/refresh', data);
};

// Update the current user's profile (username, phone, avatar_url)
export const updateProfile = (data) => {
  return api.put('/auth/me', data);
};
