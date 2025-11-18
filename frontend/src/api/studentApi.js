import axios from './axiosInstance';

// Common response handler
const handleResponse = (response) => {
  return response.data?.data || response.data || response;
};

// Admin Student Endpoints
export const adminListStudents = async (params = {}) => {
  const { q = '', status = 'all', page = 1, limit = 20 } = params;
  const response = await axios.get('/admin/students', { 
    params: { q, status, page, limit } 
  });
  return handleResponse(response);
};

export const adminAddStudent = async (studentData) => {
  const response = await axios.post('/admin/students', studentData);
  notifySubscribers();
  return handleResponse(response);
};

export const adminUpdateStudent = async (id, studentData) => {
  const response = await axios.put(`/admin/students/${id}`, studentData);
  notifySubscribers();
  return handleResponse(response);
};

export const adminDeleteStudent = async (id) => {
  const response = await axios.delete(`/admin/students/${id}`);
  notifySubscribers();
  return handleResponse(response);
};

// Instructor Student Endpoints
export const listStudents = async (params = {}) => {
  const { q = '', status = 'all', page = 1, limit = 20 } = params;
  const response = await axios.get('/instructor/students', { 
    params: { 
      q, 
      status: status === 'all' ? undefined : status, 
      page, 
      limit 
    } 
  });
  return handleResponse(response);
};

export const addStudent = async (payload) => {
  const response = await axios.post('/instructor/students', payload);
  notifySubscribers();
  return handleResponse(response);
};

export const updateStudent = async (id, studentData) => {
  const response = await axios.put(`/instructor/students/${id}`, studentData);
  notifySubscribers();
  return handleResponse(response);
};

// Common functions
export const exportStudents = async ({ q = '', status = 'all' } = {}) => {
  const response = await axios.get('/users/students/export', {
    params: { q, status },
    responseType: 'blob',
    headers: { Accept: 'text/csv' }
  });
  return response.data;
};

// Real-time updates
let refreshCallbacks = [];

const notifySubscribers = () => {
  refreshCallbacks.forEach(callback => callback());
};

export const subscribeToUpdates = (callback) => {
  refreshCallbacks.push(callback);
  return () => {
    refreshCallbacks = refreshCallbacks.filter(cb => cb !== callback);
  };
};

export const refreshStudents = () => {
  notifySubscribers();
};


