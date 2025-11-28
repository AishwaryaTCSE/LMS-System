import axios from './axiosInstance';

// ======================
// Student Dashboard API
// ======================

export const getStudentDashboard = async () => {
  try {
    const response = await axios.get('/api/v1/student/dashboard');
    return response.data?.data || response.data || response;
  } catch (error) {
    console.error('Error fetching student dashboard:', error);
    throw error;
  }
};

// Get student courses
export const getStudentCourses = async () => {
  try {
    const response = await axios.get('/api/v1/student/courses');
    return response.data?.data || [];
  } catch (error) {
    console.error('Error fetching student courses:', error);
    throw error;
  }
};

// Get pending assignments
export const getPendingAssignments = async () => {
  try {
    const response = await axios.get('/api/v1/student/assignments/pending');
    return response.data?.data || [];
  } catch (error) {
    console.error('Error fetching pending assignments:', error);
    throw error;
  }
};

// Get upcoming quizzes
export const getUpcomingQuizzes = async () => {
  try {
    const response = await axios.get('/api/v1/student/quizzes/upcoming');
    return response.data?.data || [];
  } catch (error) {
    console.error('Error fetching upcoming quizzes:', error);
    throw error;
  }
};

// Get average grade
export const getAverageGrade = async () => {
  try {
    const response = await axios.get('/api/v1/student/grades/average');
    return response.data?.data || { averageGrade: 'N/A', numericGrade: 0 };
  } catch (error) {
    console.error('Error fetching average grade:', error);
    throw error;
  }
};

// Get recent activities
export const getRecentActivities = async (limit = 10) => {
  try {
    const response = await axios.get(`/api/v1/student/activities?limit=${limit}`);
    return response.data?.data || [];
  } catch (error) {
    console.error('Error fetching recent activities:', error);
    throw error;
  }
};

// Get upcoming deadlines
export const getUpcomingDeadlines = async () => {
  try {
    const response = await axios.get('/api/v1/student/deadlines');
    return response.data?.data || [];
  } catch (error) {
    console.error('Error fetching upcoming deadlines:', error);
    throw error;
  }
};

// ======================
// Admin Dashboard API
// ======================

export const getAdminDashboard = async (query = '') => {
  try {
    const response = await axios.get(`/admin/dashboard${query}`);
    console.log('Dashboard API Response:', response);
    return {
      success: true,
      ...response.data
    };
  } catch (error) {
    console.error('Error in getAdminDashboard:', {
      message: error.message,
      response: error.response?.data,
      status: error.response?.status,
      url: error.config?.url
    });
    
    // Return a consistent response structure even on error
    return {
      success: false,
      message: error.response?.data?.message || error.message || 'Failed to load dashboard data',
      data: {
        stats: {
          totalStudents: 0,
          activeInstructors: 0,
          totalCourses: 0,
          totalRevenue: 0,
          systemHealth: 0
        },
        systemStats: {},
        recentUsers: [],
        recentActivities: [],
        analytics: {
          userGrowth: [],
          courseEngagement: []
        }
      }
    };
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