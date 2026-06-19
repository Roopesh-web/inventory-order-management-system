import api from './client';

export const dashboardApi = {
  get: () => api.get('/dashboard').then((r) => r.data),
};

export const productsApi = {
  list: () => api.get('/products').then((r) => r.data),
  get: (id) => api.get(`/products/${id}`).then((r) => r.data),
  create: (data) => api.post('/products', data).then((r) => r.data),
  update: (id, data) => api.put(`/products/${id}`, data).then((r) => r.data),
  delete: (id) => api.delete(`/products/${id}`),
};

export const customersApi = {
  list: () => api.get('/customers').then((r) => r.data),
  get: (id) => api.get(`/customers/${id}`).then((r) => r.data),
  create: (data) => api.post('/customers', data).then((r) => r.data),
  delete: (id) => api.delete(`/customers/${id}`),
};

export const ordersApi = {
  list: () => api.get('/orders').then((r) => r.data),
  get: (id) => api.get(`/orders/${id}`).then((r) => r.data),
  create: (data) => api.post('/orders', data).then((r) => r.data),
  delete: (id) => api.delete(`/orders/${id}`),
};
