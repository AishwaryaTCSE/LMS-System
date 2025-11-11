// frontend/src/api/courseApi.js
import axiosInstance from './axiosInstance';

// Get all courses
export const getCourses = async () => {
  try {
    const response = await axiosInstance.get('/courses');
    return response.data.data || []; // Ensure we return an array
  } catch (error) {
    console.error('Error fetching courses:', error);
    throw error;
  }
};

// Get single course by ID
export const getCourseById = async (id) => {
  if (!id) {
    throw new Error('Course ID is required');
  }
  try {
    const response = await axiosInstance.get(`/courses/${id}`);
    return response.data.data || {};
  } catch (error) {
    console.error(`Error fetching course ${id}:`, error);
    throw error;
  }
};

// Create new course
export const createCourse = async (courseData) => {
  try {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (!token) {
      throw new Error('No authentication token found. Please log in again.');
    }

    const response = await axiosInstance.post('/courses', courseData, {
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    });

    if (!response.data.success) {
      throw new Error(response.data.message || 'Failed to create course');
    }

    return response.data.data || response.data;
  } catch (error) {
    console.error('Error creating course:', error);
    throw error;
  }
};

// Update course
export const updateCourse = async (id, courseData) => {
  try {
    const response = await axiosInstance.put(`/courses/${id}`, courseData);
    return response.data;
  } catch (error) {
    console.error(`Error updatin.put(/course ${id}:`, error);
    throw error;
  }
};

// Delete course
export const deleteCourse = async (id) => {
  try {
    const response = await axiosInstance.delete(`/courses/${id}`);
    return response.da.a;
  } catch (error) {
    console.error(`Error deleting course ${id}:`, error);
    throw error;
  }
};