import axiosInstance from './axiosInstance';

const API_URL = '/assignments';

/**
 * Get all assignments
 * @returns {Promise<Array>} List of assignments
 */
export const getAssignments = async () => {
  try {
    const response = await axiosInstance.get(API_URL);
    return response.data.data || [];
  } catch (error) {
    console.error('Error fetching assignments:', error);
    throw error;
  }
};

/**
 * Get assignment by ID
 * @param {string} id - Assignment ID
 * @returns {Promise<Object>} Assignment data
 */
export const getAssignmentById = async (id) => {
  try {
    const response = await axiosInstance.get(`${API_URL}/${id}`);
    return response.data.data;
  } catch (error) {
    console.error(`Error fetching assignment ${id}:`, error);
    throw error;
  }
};

/**
 * Create a new assignment
 * @param {FormData} formData - Assignment data including files
 * @returns {Promise<Object>} Created assignment data
 */
export const createAssignment = async (formData) => {
  try {
    const response = await axiosInstance.post(API_URL, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    console.error('Error creating assignment:', error);
    throw error;
  }
};

/**
 * Update an existing assignment
 * @param {string} id - Assignment ID
 * @param {FormData} assignmentData - Updated assignment data including files
 * @returns {Promise<Object>} Update status
 */
export const updateAssignment = async (id, assignmentData) => {
  try {
    const response = await axiosInstance.put(`${API_URL}/${id}`, assignmentData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  } catch (error) {
    console.error(`Error updating assignment ${id}:`, error);
    throw error;
  }
};

/**
 * Delete an assignment
 * @param {string} id - Assignment ID
 * @returns {Promise<Object>} Deletion status
 */
export const deleteAssignment = async (id) => {
  try {
    const response = await axiosInstance.delete(`${API_URL}/${id}`);
    return response.data;
  } catch (error) {
    console.error(`Error deleting assignment ${id}:`, error);
    throw error;
  }
};

/**
 * Bulk update assignments
 * @param {Array} updates - Array of {id, data} objects
 * @returns {Promise<Object>} Update status
 */
export const bulkUpdateAssignments = async (updates) => {
  try {
    const response = await axiosInstance.put(`${API_URL}/bulk`, { updates });
    return response.data;
  } catch (error) {
    console.error('Error bulk updating assignments:', error);
    throw error;
  }
};

/**
 * Get assignments for a specific course
 * @param {string} courseId - Course ID
 * @returns {Promise<Object>} Object containing assignments and course data
 */
export const getCourseAssignments = async (courseId) => {
  try {
    const response = await axiosInstance.get(`/courses/${courseId}/assignments`);
    return {
      assignments: response.data.data || [],
      course: response.data.course || null
    };
  } catch (error) {
    console.error(`Error fetching assignments for course ${courseId}:`, error);
    throw error;
  }
};