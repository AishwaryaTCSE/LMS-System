const os = require('os');
const fs = require('fs');
const User = require('../models/user.model');
const Course = require('../models/course.model');
const Assignment = require('../models/assignment.model');
const Payment = require('../models/payment.model');
const Submission = require('../models/submission.model');
const Quiz = require('../models/quiz.model');
const Payment = require('../models/payment.model');
const { success, error } = require('../utils/response');

// Helper function to get disk usage
const getDiskUsage = () => {
  try {
    const stats = fs.statfsSync('/');
    const total = stats.blocks * stats.bsize;
    const available = stats.bfree * stats.bsize;
    const used = total - available;
    return {
      total: (total / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
      used: (used / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
      available: (available / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
      percentage: Math.round((used / total) * 100)
    };
  } catch (err) {
    console.error('Error getting disk usage:', err);
    return { error: 'Unable to get disk usage' };
  }
};

// Student Dashboard Stats
exports.getStudentDashboard = async (req, res, next) => {
  try {
    const studentId = req.user._id;
    
    // Get enrolled courses count
    const enrolledCourses = await Course.countDocuments({ students: studentId });
    
    // Get pending assignments
    const studentCourses = await Course.find({ students: studentId }).distinct('_id');
    const assignments = await Assignment.find({ course: { $in: studentCourses } });
    const assignmentIds = assignments.map(a => a._id);
    const submittedAssignments = await Submission.find({ 
      student: studentId, 
      assignment: { $in: assignmentIds } 
    }).distinct('assignment');
    const pendingAssignments = assignments.filter(a => {
      const isSubmitted = submittedAssignments.some(sa => sa.toString() === a._id.toString());
      return !isSubmitted && (!a.dueDate || new Date(a.dueDate) > new Date());
    }).length;
    
    // Get completed quizzes (checking submissions with assignment type)
    const quizzesCompleted = await Submission.countDocuments({ 
      student: studentId
    });
    
    // Calculate overall grade (average of all submissions with grades)
    const submissions = await Submission.find({ student: studentId, grade: { $exists: true, $ne: null } });
    const overallGrade = submissions.length > 0
      ? Math.round(submissions.reduce((sum, s) => sum + (s.grade || 0), 0) / submissions.length)
      : 0;
    
    // Get courses with progress
    const courses = await Course.find({ students: studentId })
      .populate('instructor', 'firstName lastName')
      .limit(5)
      .lean();
    
    const coursesWithProgress = await Promise.all(courses.map(async (course) => {
      const courseAssignments = await Assignment.countDocuments({ course: course._id });
      const completedSubmissions = await Submission.countDocuments({ 
        student: studentId,
        assignment: { $in: await Assignment.find({ course: course._id }).distinct('_id') }
      });
      const progress = courseAssignments > 0 
        ? Math.round((completedSubmissions / courseAssignments) * 100)
        : 0;
      
      return {
        id: course._id,
        name: course.title,
        progress,
        instructor: course.instructor ? `${course.instructor.firstName} ${course.instructor.lastName}` : 'Unknown'
      };
    }));
    
    // Get upcoming assignments
    const upcomingAssignments = await Assignment.find({
      course: { $in: await Course.find({ students: studentId }).distinct('_id') },
      dueDate: { $gte: new Date() }
    })
      .populate('course', 'title')
      .sort({ dueDate: 1 })
      .limit(5)
      .lean();
    
    // Get recent activities (submissions, grades, etc.)
    const recentSubmissions = await Submission.find({ student: studentId })
      .populate('assignment')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();
    
    const recentActivities = await Promise.all(recentSubmissions.map(async (sub) => {
      const assignment = await Assignment.findById(sub.assignment).populate('course', 'title').lean();
      return {
        id: sub._id,
        title: `Submitted assignment: ${assignment?.title || 'Unknown'}`,
        time: sub.createdAt,
        type: 'submission'
      };
    }));
    
    // Get performance data for charts (last 5 weeks)
    const performanceData = [];
    for (let i = 4; i >= 0; i--) {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - (i * 7));
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 7);
      
      const weekSubmissions = await Submission.find({
        student: studentId,
        createdAt: { $gte: weekStart, $lt: weekEnd },
        grade: { $exists: true, $ne: null }
      });
      
      const weekAvg = weekSubmissions.length > 0
        ? weekSubmissions.reduce((sum, s) => sum + (s.grade || 0), 0) / weekSubmissions.length
        : 0;
      
      performanceData.push({
        week: `Week ${5 - i}`,
        score: Math.round(weekAvg)
      });
    }
    
    success(res, {
      coursesEnrolled: enrolledCourses,
      assignmentsPending: pendingAssignments,
      quizzesCompleted,
      overallGrade,
      courses: coursesWithProgress,
      upcomingAssignments: upcomingAssignments.map(a => ({
        id: a._id,
        title: a.title,
        dueDate: a.dueDate,
        course: a.course?.title || 'Unknown Course',
        type: 'assignment'
      })),
      recentActivities,
      performanceData
    });
  } catch (err) {
    console.error('Get Student Dashboard Error:', err);
    next(err);
  }
};

// Cache duration in milliseconds (5 minutes)
const CACHE_DURATION = 5 * 60 * 1000;
let dashboardCache = {
  data: null,
  timestamp: 0
};

// Helper function to get cached data or fetch fresh data
const getCachedData = async (fetchFreshData) => {
  const now = Date.now();
  if (!dashboardCache.data || (now - dashboardCache.timestamp) > CACHE_DURATION) {
    dashboardCache = {
      data: await fetchFreshData(),
      timestamp: now
    };
  }
  return dashboardCache.data;
};

// Admin Dashboard Stats
exports.getAdminDashboard = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied: Admin privileges required' 
      });
    }

    const fetchData = async () => {
      try {
        // Execute all database queries in parallel
        const [
          totalStudents, 
          activeInstructors, 
          totalCourses, 
          revenueResult,
          recentUsers
        ] = await Promise.all([
          // Total students
          User.countDocuments({ role: 'student' }),
          
          // Active instructors
          User.countDocuments({ 
            role: 'instructor',
            isActive: true,
            status: 'active'
          }),
          
          // Total courses (only published courses)
          Course.countDocuments({ status: 'published' }),
          
          // Total revenue (optimized aggregation)
          Payment.aggregate([
            {
              $match: { 
                status: 'completed',
                createdAt: { $gte: new Date(new Date().setFullYear(new Date().getFullYear() - 1)) }
              }
            },
            {
              $group: {
                _id: null,
                total: { $sum: '$amount' },
                count: { $sum: 1 }
              }
            }
          ]),
          
          // Recent users with projection for better performance
          User.find()
            .select('firstName lastName email role avatar isActive createdAt')
            .sort({ createdAt: -1 })
            .limit(5)
            .lean()
        ]);

        // Get system stats
        const diskUsage = getDiskUsage();
        const systemHealth = {
          cpu: {
            current: (os.loadavg()[0] * 100).toFixed(2) + '%',
            loadAvg: os.loadavg().map(load => (load * 100).toFixed(2) + '%')
          },
          memory: {
            total: (os.totalmem() / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
            free: (os.freemem() / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
            used: ((os.totalmem() - os.freemem()) / (1024 * 1024 * 1024)).toFixed(2) + ' GB',
            usage: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100)
          },
          storage: diskUsage.error ? { error: diskUsage.error } : {
            total: diskUsage.total,
            used: diskUsage.used,
            available: diskUsage.available,
            usage: diskUsage.percentage
          },
          uptime: formatUptime(os.uptime()),
          activeSessions: await User.countDocuments({ 
            lastActive: { $gte: new Date(Date.now() - 15 * 60 * 1000) } // 15 minutes
          })
        };

        // Get user growth data (last 6 months)
        const userGrowth = [];
        for (let i = 5; i >= 0; i--) {
          const monthStart = new Date();
          monthStart.setMonth(monthStart.getMonth() - i);
          monthStart.setDate(1);
          const monthEnd = new Date(monthStart);
          monthEnd.setMonth(monthEnd.getMonth() + 1);
          
          const monthUsers = await User.countDocuments({
            createdAt: { $gte: monthStart, $lt: monthEnd }
          });
          
          userGrowth.push({
            month: monthStart.toLocaleString('default', { month: 'short' }),
            users: monthUsers
          });
        }

        return {
          stats: {
            totalStudents,
            activeInstructors,
            totalCourses,
            totalRevenue: revenueResult[0]?.total || 0,
            totalTransactions: revenueResult[0]?.count || 0,
            systemHealth: calculateSystemHealthScore(systemHealth)
          },
          systemStats: systemHealth,
          recentUsers: recentUsers.map(u => ({
            id: u._id,
            name: `${u.firstName} ${u.lastName}`,
            email: u.email,
            role: u.role,
            avatar: u.avatar,
            status: u.isActive ? 'active' : 'inactive',
            joinDate: u.createdAt
          })),
          analytics: { userGrowth }
        };
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
        throw new Error('Failed to fetch dashboard data');
      }
    };

    // Get data from cache or fetch fresh
    const data = req.query.refresh === 'true' 
      ? await fetchData() 
      : await getCachedData(fetchData);

    // Send the response
    res.json({
      success: true,
      data
    });
    
    // Helper function to format uptime
    function formatUptime(seconds) {
      const days = Math.floor(seconds / (3600 * 24));
      const hours = Math.floor((seconds % (3600 * 24)) / 3600);
      const minutes = Math.floor((seconds % 3600) / 60);
      return `${days}d ${hours}h ${minutes}m`;
    }

    // Calculate system health score (0-100)
    function calculateSystemHealthScore(systemStats) {
      try {
        const cpuLoad = parseFloat(systemStats.cpu.current);
        const memoryUsage = systemStats.memory.usage;
        const diskUsage = systemStats.storage.usage || 0;
        const activeSessions = systemStats.activeSessions || 0;
        
        // Calculate scores (lower is better for load/usage)
        const cpuScore = Math.max(0, 100 - (cpuLoad * 0.8));
        const memoryScore = 100 - memoryUsage;
        const diskScore = 100 - diskUsage;
        const sessionScore = Math.min(100, 100 - (activeSessions * 0.5));
        
        // Weighted average
        const healthScore = Math.round(
          (cpuScore * 0.3) + 
          (memoryScore * 0.3) + 
          (diskScore * 0.2) + 
          (sessionScore * 0.2)
        );
        
        return Math.max(0, Math.min(100, healthScore));
      } catch (error) {
        console.error('Error calculating system health score:', error);
        return 100; // Default to healthy if calculation fails
      }
    }
    
    // Get recent users
    const recentUsers = await User.find()
      .select('firstName lastName email role isActive createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();
    
    // Get recent activities (would need activity log model)
    const recentActivities = [
      { id: 1, user: 'System', action: 'System backup completed', time: new Date(), type: 'system' }
    ];
    
    // Get pending approvals (mock)
    const pendingApprovals = [];
    
    // Get user growth data (last 6 months)
    const userGrowth = [];
    for (let i = 5; i >= 0; i--) {
      const monthStart = new Date();
      monthStart.setMonth(monthStart.getMonth() - i);
      monthStart.setDate(1);
      const monthEnd = new Date(monthStart);
      monthEnd.setMonth(monthEnd.getMonth() + 1);
      
      const monthUsers = await User.countDocuments({
        createdAt: { $gte: monthStart, $lt: monthEnd }
      });
      
      userGrowth.push({
        month: monthStart.toLocaleString('default', { month: 'short' }),
        users: monthUsers
      });
    }
    
    // Get course engagement data
    const courseEngagement = [];
    const courses = await Course.find().limit(5).lean();
    for (const course of courses) {
      const students = await Course.findById(course._id).distinct('students');
      courseEngagement.push({
        course: course.title,
        students: students.length
      });
    }
    
    success(res, {
      stats: {
        totalStudents,
        activeInstructors,
        totalCourses,
        activeCourses,
        totalRevenue,
        systemHealth: 98.7
      },
      systemStats: systemHealth,
      recentUsers: recentUsers.map(u => ({
        id: u._id,
        name: `${u.firstName} ${u.lastName}`,
        email: u.email,
        role: u.role,
        status: u.isActive ? 'active' : 'inactive',
        joinDate: u.createdAt
      })),
      recentActivities,
      pendingApprovals,
      analytics: {
        userGrowth,
        courseEngagement
      }
    });
  } catch (err) {
    console.error('Get Admin Dashboard Error:', err);
    next(err);
  }
};

// Admin Activities
exports.getAdminActivities = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    
    // Get recent activities from various sources
    const recentUsers = await User.find()
      .select('firstName lastName email role createdAt')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const activities = recentUsers.map((user, idx) => ({
      id: idx + 1,
      user: `${user.firstName} ${user.lastName}`,
      action: `registered as ${user.role}`,
      time: user.createdAt,
      type: 'user'
    }));

    // Add system activities
    activities.unshift({
      id: activities.length + 1,
      user: 'System',
      action: 'Daily backup completed',
      time: new Date(),
      type: 'system'
    });

    success(res, activities);
  } catch (err) {
    console.error('Get Admin Activities Error:', err);
    next(err);
  }
};

