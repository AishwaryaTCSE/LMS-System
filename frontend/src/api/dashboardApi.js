import axios from './axiosInstance';

// Student Dashboard API
export const getStudentDashboard = async () => {
  try {
    const response = await axios.get('/student/dashboard');
    return response.data?.data || response.data || response;
  } catch (error) {
    console.error('Error fetching student dashboard:', error);
    throw error;
  }
};

// Admin Dashboard API
export const getAdminDashboard = async () => {
  try {
    const response = await axios.get('/admin/dashboard');
    return response.data?.data || response.data || response;
  } catch (error) {
    console.error('Error fetching admin dashboard:', error);
    throw error;
  }
};

// Instructor Dashboard API
export const getInstructorDashboard = async () => {
  try {
    const response = await axios.get('/instructor/dashboard/overview');
    return response.data?.data || response.data || response;
  } catch (error) {
    console.error('Error fetching instructor dashboard:', error);
    // Return mock data in case of error for development
    return {
      stats: {
        totalStudents: 0,
        totalCourses: 0,
        activeCourses: 0,
        assignmentsDue: 0
      },
      recentActivity: [],
      upcomingEvents: []
    };
  }
};