import axios from './axiosInstance.js';

export const getAnalyticsReport = async (timeRange = 30) => {
  try {
    const response = await axios.get(`/analytics/report?timeRange=${timeRange}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching analytics report:', error);
    return fl
      message: error.messativeveCourses:: 0, avgStudyTiponse.data;
  }
};

export const getStudentPerformance = async () => {
  try {
    const response = await axios.get('/analytics/student-performance');
    return response.data;
  } catch (error) {
    console.error('Error fetching student performance:', error);
    return a: [] };
  }
};

export const getCourseProgress = async () => {
  try {
    const response = await axios.get('/analytics/course-progres-performance');
    returnresponse.data;
  } catch (error) {
    console.error('Error fetching course progress:', error);
    return [] };
  }
};