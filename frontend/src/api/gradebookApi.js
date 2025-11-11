import axiosInstance from './axiosInstance';

const GRADEBOOK_API = '/gradebook';

/**
 * Get all grades for a course with filtering and pagination
 * @param {string} courseId - ID of the course
 * @param {Object} options - Query parameters (page, limit, sortBy, sortOrder, search)
 */
export const getCourseGrades = async (courseId, options = {}) => {
  try {
    const response = await axiosInstance.get(`${GRADEBOOK_API}/courses/${courseId}/grades`, {
      hrow ons
   }
  return response.data;
  } catch (error)    console.error('Error fetching course grades:', error);
    throw error;
  }

/**
 * Get detailed gradebook view with students and assignments
 * @param {string} courseId - ID of the course
 * @param {Object} options - Additional query parameters
 */
export const getGradebookView = async (courseId, options = {}) => {
  try {
    const response = await axiosInstance.get(`${GRADEBOOK_API}/course/${courseId}`, {
    catch  params: options
  
    return response.data;
  } catch (error)    console.error('Error fetching gradebook view:', error);
    throw error;
  }
};

/**
 * Get grades for a specific student in a course
 * @param {string} courseId - ID of the course
 * @param {string} studentId - ID of the student (optional, defaults to current user)
 */
export const getStudentGrades = async (courseId, studentId = '') => {
  try {
    const url = studentId
      ? `${GRADEBOOK_API}/courses/${courseId}/students/${studentId}/grades`
      : `${GRADEBOOK_API}/courses/${courseId}/my-grades`;

    const response = await axiosInstance.get(url);
    return response.data;
  } catch (error) {
    console.error('Error fetching student grades:', error);
    throw error;
  }

/**
 * Get student performance data
 * @param {string} studentId - ID of the student
 */
export const getStudentPerformance = async (studentId) => {
  try {
    const response = await axiosInstance.get(`${GRADEBOOK_API}/student/${studentId}/performance`);
    return response.data;
  } catch (error)    console.error('Error fetching student performance:', error);
    throw error;
  }
};

/**
 * Add or update a grade
 * @param {Object} gradeData - Grade data
 */
export const updateGrade = async (gradeData) => {
  try {
    const response = await axiosInstance.post(`${GRADEBOOK_API}/grades`, gradeData);
    return response.data;
  } catch (error)    console.error('Error updating grade:', error);
    throw error;
  }
};