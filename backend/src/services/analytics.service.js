const { google } = require('googleapis');
const Course = require('../models/course.model');
const User = require('../models/user.model');
const Assignment = require('../models/assignment.model');
const Submission = require('../models/submission.model');
const Enrollment = require('../models/enrollment.model');
const Message = process.env.NODE_ENV !== 'test' ? require('../models/message.model') : null;
const cache = require('../utils/cache');
const logger = require('../utils/logger');

// Initialize Google Analytics Data API
const initializeAnalytics = () => {
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.warn('Google Analytics credentials not configured');
    return null;
  }
  try {
    const auth = new google.auth.GoogleAuth({
      keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
      scopes: ['https://www.googleapis.com/auth/analytics.readonly']
    });
    return google.analyticsdata({ version: 'v1beta', auth });
  } catch (error) {
    console.error('Failed to initialize Google Analytics:', error);
    return null;
  }
};

const analyticsData = initializeAnalytics();

/**
 * Generate a simple analytics report
 */
const CACHE_TTL = 3600; // 1 hour

/**
 * Get monthly user growth data for the last 6 months
 * @param {Date} startDate - The start date for the data range
 * @returns {Object} Object containing months array, newStudents array, and newInstructors array
 */
const getMonthlyUserGrowth = async (startDate) => {
  try {
    // First, get all months in the range for consistent data points
    const months = [];
    const currentDate = new Date();
    const tempDate = new Date(startDate);
    
    // Generate all month labels in the range (e.g., '2023-01')
    while (tempDate <= currentDate) {
      const year = tempDate.getFullYear();
      const month = tempDate.getMonth() + 1;
      months.push(`${year}-${month.toString().padStart(2, '0')}`);
      tempDate.setMonth(tempDate.getMonth() + 1);
    }

    // Get user registration data with a single aggregation
    const result = await User.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate },
          role: { $in: ['student', 'instructor'] }
        }
      },
      {
        $project: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          role: 1
        }
      },
      {
        $group: {
          _id: {
            year: '$year',
            month: '$month',
            role: '$role'
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: {
            year: '$_id.year',
            month: '$_id.month'
          },
          roles: {
            $push: {
              role: '$_id.role',
              count: '$count'
            }
          }
        }
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 }
      }
    ]);

    // Initialize arrays with zeros for each month
    const newStudents = new Array(months.length).fill(0);
    const newInstructors = new Array(months.length).fill(0);

    // Fill in the actual counts
    result.forEach(monthData => {
      const monthStr = `${monthData._id.year}-${monthData._id.month.toString().padStart(2, '0')}`;
      const monthIndex = months.indexOf(monthStr);
      
      if (monthIndex !== -1) {
        monthData.roles.forEach(roleData => {
          if (roleData.role === 'student') {
            newStudents[monthIndex] = roleData.count;
          } else if (roleData.role === 'instructor') {
            newInstructors[monthIndex] = roleData.count;
          }
        });
      }
    });

    // Calculate cumulative sums for running totals
    for (let i = 1; i < months.length; i++) {
      newStudents[i] += newStudents[i - 1];
      newInstructors[i] += newInstructors[i - 1];
    }
    
    return {
      months,
      newStudents,
      newInstructors,
      totalStudents: newStudents[newStudents.length - 1] || 0,
      totalInstructors: newInstructors[newInstructors.length - 1] || 0
    };
    
  } catch (error) {
    logger.error('Error getting user growth data:', error);
    // Return empty data structure with the correct shape
    return {
      months: [],
      newStudents: [],
      newInstructors: [],
      totalStudents: 0,
      totalInstructors: 0
    };
  }
};

/**
 * Get top enrolled courses with additional metadata
 * @param {number} limit - Maximum number of courses to return (default: 5)
 * @returns {Array} Array of course objects with title, enrollments, and completion rate
 */
const getTopCourses = async (limit = 5) => {
  try {
    const result = await Course.aggregate([
      {
        $lookup: {
          from: 'enrollments',
          localField: '_id',
          foreignField: 'course',
          as: 'enrollments'
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: 'instructor',
          foreignField: '_id',
          as: 'instructorInfo'
        }
      },
      {
        $unwind: {
          path: '$instructorInfo',
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          title: 1,
          slug: 1,
          instructor: {
            name: {
              $ifNull: [
                { $concat: ['$instructorInfo.firstName', ' ', '$instructorInfo.lastName'] },
                'Unknown Instructor'
              ]
            },
            id: '$instructorInfo._id'
          },
          thumbnail: 1,
          totalEnrollments: { $size: '$enrollments' },
          completedEnrollments: {
            $size: {
              $filter: {
                input: '$enrollments',
                as: 'enrollment',
                cond: { $eq: ['$$enrollment.status', 'completed'] }
              }
            }
          },
          enrollments: {
            $map: {
              input: '$enrollments',
              as: 'enrollment',
              in: {
                studentId: '$$enrollment.student',
                enrolledAt: '$$enrollment.enrolledAt',
                status: '$$enrollment.status',
                completedAt: '$$enrollment.completedAt'
              }
            }
          }
        }
      },
      {
        $addFields: {
          completionRate: {
            $cond: [
              { $eq: ['$totalEnrollments', 0] },
              0,
              { $multiply: [{ $divide: ['$completedEnrollments', '$totalEnrollments'] }, 100] }
            ]
          }
        }
      },
      { $sort: { totalEnrollments: -1 } },
      { $limit: limit }
    ]);
    
    return result.map(course => ({
      id: course._id,
      title: course.title,
      slug: course.slug,
      instructor: course.instructor,
      thumbnail: course.thumbnail,
      enrollments: course.totalEnrollments,
      completedEnrollments: course.completedEnrollments,
      completionRate: course.completionRate.toFixed(1),
      enrollmentData: course.enrollments
    }));
    
  } catch (error) {
    logger.error('Error getting top courses:', error);
    return [];
  }
};

const generateReport = async () => {
  const cacheKey = 'analytics:report';
  try {
    // Try to get from cache first
    const cachedReport = await cache.get(cacheKey);
    if (cachedReport) {
      logger.info('Serving analytics report from cache');
      return { data: cachedReport };
    }

    logger.info('Generating fresh analytics report...');
    
    // Generate fresh report with better error handling
    let totalCourses = 0, activeCourses = 0, totalStudents = 0, 
        totalInstructors = 0, totalEnrollments = 0, completedEnrollments = 0;
    
    try {
      const results = await Promise.allSettled([
        Course.countDocuments(),
        Course.countDocuments({ status: 'active' }),
        User.countDocuments({ role: 'student' }),
        User.countDocuments({ role: 'instructor' }),
        Enrollment.countDocuments(),
        Enrollment.countDocuments({ status: 'completed' })
      ]);

      // Extract results with proper error handling
      [
        { value: totalCourses = 0 },
        { value: activeCourses = 0 },
        { value: totalStudents = 0 },
        { value: totalInstructors = 0 },
        { value: totalEnrollments = 0 },
        { value: completedEnrollments = 0 }
      ] = results.map(r => r.status === 'fulfilled' ? r : { value: 0 });
      
    } catch (error) {
      logger.error('Error in analytics queries:', error);
    }

    // Get user growth data for the last 6 months
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);
    
    const userGrowth = await getMonthlyUserGrowth(sixMonthsAgo);
    const topCourses = await getTopCourses(5);

    // Format the report to match frontend expectations
    const report = {
      summary: {
        totalCourses: Number(totalCourses) || 0,
        activeCourses: Number(activeCourses) || 0,
        totalStudents: Number(totalStudents) || 0,
        totalInstructors: Number(totalInstructors) || 0,
        totalEnrollments: Number(totalEnrollments) || 0,
        completedEnrollments: Number(completedEnrollments) || 0
      },
      userGrowth: {
        months: Array.isArray(userGrowth?.months) ? userGrowth.months : [],
        newStudents: Array.isArray(userGrowth?.newStudents) 
          ? userGrowth.newStudents.map(Number) 
          : [],
        newInstructors: Array.isArray(userGrowth?.newInstructors) 
          ? userGrowth.newInstructors.map(Number) 
          : []
      },
      topCourses: Array.isArray(topCourses) 
        ? topCourses.map(course => ({
            title: course.title || 'Untitled Course',
            enrollments: Number(course.enrollments) || 0
          }))
        : []
    };

    // Cache the report for 1 hour
    await cache.set(cacheKey, report, CACHE_TTL);
    return { data: report };
  } catch (error) {
    logger.error('Failed to generate analytics report:', error);
    throw new Error('Failed to generate analytics report: ' + error.message);
  }
};

/**
 * Get course enrollment metrics
 */
const getCourseEnrollmentMetrics = async (courseId = null) => {
  try {
    const query = courseId ? { _id: courseId } : {};
    const courses = await Course.find(query).select('title students enrollmentCount createdAt');
    return courses.map(course => ({
      courseId: course._id,
      courseName: course.title,
      enrollments: course.students?.length || course.enrollmentCount || 0,
      createdAt: course.createdAt
    }));
  } catch (error) {
    console.error('Error fetching enrollment metrics:', error);
    throw error;
  }
};

/**
 * Get completion rates for a course
 */
const getCompletionRates = async (courseId) => {
  try {
    const course = await Course.findById(courseId).populate('students');
    if (!course) throw new Error('Course not found');
    
    const totalStudents = course.students.length;
    if (totalStudents === 0) return { completionRate: 0, totalStudents: 0, completed: 0 };
    
    const assignments = await Assignment.find({ course: courseId });
    const assignmentIds = assignments.map(a => a._id);
    
    const completedCount = await Submission.aggregate([
      { $match: { assignment: { $in: assignmentIds }, status: 'graded' } },
      { $group: { _id: '$student', completedAssignments: { $sum: 1 } } },
      { $match: { completedAssignments: { $gte: assignments.length * 0.8 } } },
      { $count: 'completed' }
    ]);
    
    const completed = completedCount[0]?.completed || 0;
    const completionRate = (completed / totalStudents) * 100;
    
    return {
      completionRate: Math.round(completionRate * 100) / 100,
      totalStudents,
      completed
    };
  } catch (error) {
    console.error('Error calculating completion rates:', error);
    throw error;
  }
};

/**
 * Get average grades for a course
 */
const getAverageGrades = async (courseId) => {
  try {
    const assignments = await Assignment.find({ course: courseId });
    const assignmentIds = assignments.map(a => a._id);
    
    const gradeStats = await Submission.aggregate([
      { $match: { assignment: { $in: assignmentIds }, status: 'graded', marksAwarded: { $exists: true } } },
      { $group: { _id: null, averageGrade: { $avg: '$percentage' }, totalSubmissions: { $sum: 1 } } }
    ]);
    
    return gradeStats[0] || { averageGrade: 0, totalSubmissions: 0 };
  } catch (error) {
    console.error('Error calculating average grades:', error);
    throw error;
  }
};

/**
 * Get engagement metrics
 */
const getEngagementMetrics = async (startDate, endDate) => {
  try {
    const dateFilter = {
      createdAt: {
        $gte: startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        $lte: endDate || new Date()
      }
    };
    
    const [messageCount, submissionCount, activeUsers] = await Promise.all([
      Message.countDocuments(dateFilter),
      Submission.countDocuments(dateFilter),
      User.countDocuments({ lastLogin: dateFilter.createdAt })
    ]);
    
    return {
      messages: messageCount,
      submissions: submissionCount,
      activeUsers,
      period: { start: dateFilter.createdAt.$gte, end: dateFilter.createdAt.$lte }
    };
  } catch (error) {
    console.error('Error fetching engagement metrics:', error);
    throw error;
  }
};

/**
 * Get activity heatmap data
 */
const getActivityHeatmap = async (userId, days = 30) => {
  try {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const submissions = await Submission.aggregate([
      { $match: { student: userId, createdAt: { $gte: startDate } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    
    return submissions.map(s => ({ date: s._id, activity: s.count }));
  } catch (error) {
    console.error('Error generating activity heatmap:', error);
    throw error;
  }
};

/**
 * Get top performing students
 */
const getTopPerformingStudents = async (courseId, limit = 10) => {
  try {
    const assignments = await Assignment.find({ course: courseId });
    const assignmentIds = assignments.map(a => a._id);
    
    const topStudents = await Submission.aggregate([
      { $match: { assignment: { $in: assignmentIds }, status: 'graded' } },
      { $group: { _id: '$student', averageGrade: { $avg: '$percentage' }, totalSubmissions: { $sum: 1 } } },
      { $sort: { averageGrade: -1 } },
      { $limit: limit },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'student' } },
      { $unwind: '$student' },
      { $project: { studentId: '$_id', studentName: { $concat: ['$student.firstName', ' ', '$student.lastName'] }, averageGrade: { $round: ['$averageGrade', 2] }, totalSubmissions: 1 } }
    ]);
    
    return topStudents;
  } catch (error) {
    console.error('Error fetching top students:', error);
    throw error;
  }
};

/**
 * Fetch Google Analytics data
 */
const getGoogleAnalyticsData = async (propertyId, startDate, endDate) => {
  if (!analyticsData) return { error: 'Google Analytics not configured' };
  
  try {
    const response = await analyticsData.properties.runReport({
      property: `properties/${propertyId || process.env.GA4_PROPERTY_ID}`,
      requestBody: {
        dateRanges: [{ startDate: startDate || '30daysAgo', endDate: endDate || 'today' }],
        metrics: [{ name: 'activeUsers' }, { name: 'sessions' }, { name: 'averageSessionDuration' }],
        dimensions: [{ name: 'date' }]
      }
    });
    return response.data;
  } catch (error) {
    console.error('Google Analytics API Error:', error);
    return { error: error.message };
  }
};

/**
 * Generate AI-powered insights using Google AI/Vertex AI
 */
const generateAIInsights = async (analyticsData) => {
  try {
    // Check if Google AI credentials are available
    if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && !process.env.GOOGLE_AI_CREDENTIALS) {
      return {
        success: false,
        message: 'Google AI credentials not configured',
        insights: null,
        fallback: generateFallbackInsights(analyticsData)
      };
    }
    
    // For now, return computed insights with a note about AI availability
    const insights = generateFallbackInsights(analyticsData);
    
    return {
      success: true,
      message: 'Analytics computed successfully',
      insights,
      aiEnhanced: false
    };
  } catch (error) {
    console.error('AI insights generation error:', error);
    return {
      success: false,
      message: error.message,
      insights: generateFallbackInsights(analyticsData)
    };
  }
};

/**
 * Generate fallback insights without AI
 */
const generateFallbackInsights = (data) => {
  const insights = [];
  
  // Enrollment insights
  if (data.enrollments) {
    const totalEnrollments = data.enrollments.reduce((sum, e) => sum + e.enrollments, 0);
    insights.push({
      category: 'enrollment',
      title: 'Enrollment Trends',
      description: `Total enrollments: ${totalEnrollments} across ${data.enrollments.length} courses`,
      recommendation: totalEnrollments < 100 ? 'Consider marketing campaigns to boost enrollment' : 'Maintain current enrollment strategies'
    });
  }
  
  // Completion rate insights
  if (data.completionRate !== undefined) {
    insights.push({
      category: 'completion',
      title: 'Course Completion',
      description: `Current completion rate: ${data.completionRate.toFixed(2)}%`,
      recommendation: data.completionRate < 50 
        ? 'Low completion rate detected. Consider: 1) Breaking content into smaller modules, 2) Adding more engaging activities, 3) Providing better support'
        : data.completionRate < 75
        ? 'Moderate completion rate. Consider adding progress tracking and motivational elements'
        : 'Excellent completion rate! Share best practices with other courses'
    });
  }
  
  // Average grades insights
  if (data.averageGrade !== undefined) {
    insights.push({
      category: 'performance',
      title: 'Student Performance',
      description: `Average grade: ${data.averageGrade.toFixed(2)}%`,
      recommendation: data.averageGrade < 60
        ? 'Performance concerns detected. Consider: 1) Reviewing assignment difficulty, 2) Adding supplementary materials, 3) Offering tutoring'
        : data.averageGrade > 90
        ? 'Very high performance. Consider increasing challenge level or adding advanced content'
        : 'Performance is within acceptable range'
    });
  }
  
  // Engagement insights
  if (data.engagement) {
    insights.push({
      category: 'engagement',
      title: 'Student Engagement',
      description: `Active users: ${data.engagement.activeUsers}, Messages: ${data.engagement.messages}, Submissions: ${data.engagement.submissions}`,
      recommendation: data.engagement.activeUsers < data.totalStudents * 0.5
        ? 'Low engagement detected. Consider: 1) Sending reminders, 2) Adding interactive elements, 3) Creating discussion forums'
        : 'Good engagement levels. Continue current strategies'
    });
  }
  
  return insights;
};

/**
 * Get comprehensive analytics overview with AI insights
 */
const getAnalyticsOverview = async () => {
  try {
    const [report, enrollments, engagement] = await Promise.all([
      generateReport(),
      getCourseEnrollmentMetrics(),
      getEngagementMetrics()
    ]);
    
    const analyticsData = {
      ...report,
      enrollments,
      engagement,
      totalStudents: report.totalStudents
    };
    
    const aiInsights = await generateAIInsights(analyticsData);
    
    return {
      ...analyticsData,
      insights: aiInsights.insights,
      aiEnhanced: aiInsights.aiEnhanced || false,
      generatedAt: new Date()
    };
  } catch (error) {
    console.error('Error generating analytics overview:', error);
    throw error;
  }
};

/**
 * Get course-specific analytics with AI insights
 */
const getCourseAnalyticsWithInsights = async (courseId) => {
  try {
    const [enrollments, completionRate, averageGrades] = await Promise.all([
      getCourseEnrollmentMetrics(courseId),
      getCompletionRates(courseId),
      getAverageGrades(courseId)
    ]);
    
    const analyticsData = {
      courseId,
      enrollments: enrollments[0]?.enrollments || 0,
      completionRate: completionRate.completionRate,
      totalStudents: completionRate.totalStudents,
      averageGrade: averageGrades.averageGrade
    };
    
    const aiInsights = await generateAIInsights(analyticsData);
    
    return {
      ...analyticsData,
      insights: aiInsights.insights,
      aiEnhanced: aiInsights.aiEnhanced || false
    };
  } catch (error) {
    console.error('Error generating course analytics:', error);
    throw error;
  }
};

module.exports = {
  generateReport,
  getCourseEnrollmentMetrics,
  getCompletionRates,
  getAverageGrades,
  getEngagementMetrics,
  getActivityHeatmap,
  getTopPerformingStudents,
  getGoogleAnalyticsData,
  generateAIInsights,
  getAnalyticsOverview,
  getCourseAnalyticsWithInsights
};
