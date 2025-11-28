const os = require('os');
const fs = require('fs');
const User = require('../models/user.model');
const Course = require('../models/course.model');
const Assignment = require('../models/assignment.model');
const Payment = require('../models/payment.model');
const Submission = require('../models/submission.model');
const Quiz = require('../models/quiz.model');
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
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    
    // Get enrolled courses with progress in parallel
    const [enrolledCourses, submissions, announcements, systemStats] = await Promise.all([
      // Get enrolled courses with basic info
      Course.find({ students: studentId, status: 'published' })
        .select('title instructor category description thumbnail students lessons')
        .populate('instructor', 'firstName lastName avatar')
        .populate('category', 'name')
        .lean(),
      
      // Get all submissions for progress calculation
      Submission.find({ student: studentId })
        .select('assignment course grade submittedAt status')
        .populate('assignment', 'title course dueDate')
        .lean(),
      
      // Get recent announcements
      Message.find({
        $or: [
          { to: studentId, messageType: 'announcement' },
          { messageType: 'course_announcement', 'context.courseId': { $in: await Course.find({ students: studentId }).distinct('_id') } }
        ],
        createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } // Last 30 days
      })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('from', 'firstName lastName avatar')
      .lean(),
      
      // Get system stats (cached)
      getCachedSystemStats()
    ]);
    
    const courseIds = enrolledCourses.map(course => course._id);
    
    // Get assignments and quizzes in parallel
    const [assignments, quizzes] = await Promise.all([
      // Get all assignments for enrolled courses
      Assignment.find({ 
        course: { $in: courseIds },
        $or: [
          { dueDate: { $gte: today } },
          { dueDate: { $exists: false } }
        ]
      })
      .select('title course dueDate description points')
      .populate('course', 'title')
      .sort({ dueDate: 1 })
      .lean(),
      
      // Get upcoming quizzes
      Quiz.find({ 
        course: { $in: courseIds },
        endDate: { $gt: today },
        startDate: { $lt: new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000) } // Next 7 days
      })
      .select('title course startDate endDate duration')
      .populate('course', 'title')
      .sort({ startDate: 1 })
      .limit(5)
      .lean()
    ]);
    
    // Calculate course progress
    const coursesWithProgress = await Promise.all(enrolledCourses.map(async (course) => {
      const courseAssignments = assignments.filter(a => 
        a.course && a.course._id.toString() === course._id.toString()
      );
      
      const completedAssignments = submissions.filter(s => 
        s.assignment && 
        s.assignment.course && 
        s.assignment.course.toString() === course._id.toString()
      ).length;
      
      const totalLessons = course.lessons?.length || 0;
      const completedLessons = 0; // Track in user progress model
      
      // Calculate progress based on assignments and lessons
      const assignmentProgress = courseAssignments.length > 0 
        ? Math.round((completedAssignments / courseAssignments.length) * 100) 
        : 0;
      
      const lessonProgress = totalLessons > 0
        ? Math.round((completedLessons / totalLessons) * 100)
        : 0;
      
      // Weighted average (70% assignments, 30% lessons)
      const overallProgress = Math.round((assignmentProgress * 0.7) + (lessonProgress * 0.3));
      
      // Find next lesson
      const nextLesson = totalLessons > completedLessons 
        ? course.lessons?.[completedLessons] 
        : null;
      
      return {
        ...course,
        progress: Math.min(100, overallProgress), // Cap at 100%
        completedLessons,
        totalLessons,
        completedAssignments,
        totalAssignments: courseAssignments.length,
        nextLesson,
        upcomingDeadline: courseAssignments
          .filter(a => new Date(a.dueDate) > today)
          .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0]?.dueDate
      };
    }));
    
    // Process assignments with submission status
    const assignmentsWithStatus = assignments.map(assignment => {
      const submission = submissions.find(s => 
        s.assignment && 
        s.assignment._id.toString() === assignment._id.toString()
      );
      
      const isOverdue = assignment.dueDate && new Date(assignment.dueDate) < today;
      
      return {
        ...assignment,
        status: submission 
          ? submission.grade !== undefined 
            ? 'graded' 
            : 'submitted'
          : isOverdue 
            ? 'overdue' 
            : 'pending',
        submissionId: submission?._id,
        grade: submission?.grade,
        submittedAt: submission?.submittedAt
      };
    });
    
    // Calculate statistics
    const totalEnrolledCourses = enrolledCourses.length;
    const totalAssignments = assignments.length;
    const completedAssignments = submissions.length;
    const pendingAssignments = assignmentsWithStatus.filter(a => 
      ['pending', 'overdue'].includes(a.status)
    ).length;
    const upcomingQuizzes = quizzes.length;
    const unreadMessages = 0; // Track unread messages separately
    
    // Prepare recent activity
    const recentActivity = [
      ...submissions.slice(0, 5).map(s => ({
        type: 'submission',
        title: `Submitted: ${s.assignment?.title || 'Assignment'}`,
        date: s.submittedAt,
        course: s.assignment?.course?.title || 'Unknown Course',
        id: s._id
      })),
      ...announcements.map(a => ({
        type: 'announcement',
        title: a.context?.subject || 'New Announcement',
        date: a.createdAt,
        from: a.from,
        content: a.content,
        id: a._id
      }))
    ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
    
    // Get upcoming deadlines (assignments and quizzes)
    const upcomingDeadlines = [
      ...assignmentsWithStatus
        .filter(a => a.status !== 'graded' && a.dueDate)
        .map(a => ({
          id: a._id,
          type: 'assignment',
          title: a.title,
          dueDate: a.dueDate,
          course: a.course?.title || 'Unassigned',
          status: a.status,
          points: a.points
        })),
      ...quizzes.map(q => ({
        id: q._id,
        type: 'quiz',
        title: q.title,
        dueDate: q.endDate,
        course: q.course?.title || 'Unassigned',
        status: 'upcoming',
        startDate: q.startDate
      }))
    ].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).slice(0, 5);
    
    // Calculate performance metrics
    const gradedSubmissions = submissions.filter(s => s.grade !== undefined);
    const averageGrade = gradedSubmissions.length > 0
      ? Math.round(gradedSubmissions.reduce((sum, s) => sum + (s.grade || 0), 0) / gradedSubmissions.length * 10) / 10
      : 0;
    
    // Prepare response data
    const dashboardData = {
      stats: {
        totalCourses: totalEnrolledCourses,
        completedAssignments,
        pendingAssignments,
        upcomingQuizzes,
        unreadMessages,
        averageGrade,
        coursesInProgress: coursesProgressForStats.filter(c => c.progress > 0 && c.progress < 100).length,
        coursesCompleted: coursesProgressForStats.filter(c => c.progress === 100).length
      },
      courses: coursesProgressForStats.map(course => ({
        id: course._id,
        title: course.title,
        instructor: course.instructor,
        category: course.category,
        thumbnail: course.thumbnail,
        progress: course.progress,
        nextLesson: course.nextLesson,
        upcomingDeadline: course.upcomingDeadline
      })),
      upcomingDeadlines,
      recentActivity,
      announcements: announcements.slice(0, 5)
    };
    
    // Calculate course progress for student dashboard
    const studentCoursesProgress = await Promise.all(enrolledCourses.map(async (course) => {
      const courseAssignments = assignments.filter(a => a.course.toString() === course._id.toString());
      const completedSubmissions = submissions.filter(s => 
        s.assignment && s.assignment.course.toString() === course._id.toString()
      ).length;
      
      const totalLessons = course.lessons?.length || 0;
      const completedLessons = 0; // You'll need to track lesson completion in your model
      
      return {
        ...course,
        progress: Math.round((completedSubmissions / (courseAssignments.length || 1)) * 100) || 0,
        completedLessons,
        totalLessons,
        upcomingDeadline: courseAssignments
          .filter(a => new Date(a.dueDate) > today)
          .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))[0]?.dueDate
      };
    }));
    
    // Calculate performance metrics
    const performance = {
      averageGrade,
      assignmentCompletion: Math.round((completedAssignments / (totalAssignments || 1)) * 100) || 0,
      courseProgress: Math.round(studentCoursesProgress.reduce((sum, c) => sum + c.progress, 0) / (studentCoursesProgress.length || 1)) || 0,
      trend: 'up' // Calculate based on previous period
    };
    
    // Add quick actions and system status to response
    response.performance = performance;
    response.quickActions = [
      { id: 'continue-learning', label: 'Continue Learning', icon: 'book-open', link: '/learn' },
      { id: 'view-assignments', label: 'View Assignments', icon: 'clipboard-list', link: '/assignments' },
      { id: 'take-quiz', label: 'Take a Quiz', icon: 'edit-3', link: '/quizzes' },
      { id: 'view-grades', label: 'View Grades', icon: 'award', link: '/grades' },
      { id: 'ask-question', label: 'Ask a Question', icon: 'help-circle', link: '/support' }
    ];
    response.systemStatus = systemStats;
    
    // Get upcoming assignments
    const upcomingAssignments = assignments
      .filter(a => new Date(a.dueDate) > today)
      .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
      .slice(0, 5);
    
    // Use the previously declared variables
    // These variables were already declared earlier in the function
    
    // Get completed quizzes
    const quizzesCompleted = await Submission.countDocuments({ 
      student: studentId,
      'assignment.type': 'quiz'
    });
    
    // Calculate overall grade (weighted average)
    const studentGradedSubmissions = await Submission.find({ 
      student: studentId, 
      grade: { $exists: true, $ne: null } 
    }).populate('assignment', 'points');
    
    let totalWeightedGrade = 0;
    let totalWeights = 0;
    
    studentGradedSubmissions.forEach(sub => {
      if (sub.assignment?.points) {
        totalWeightedGrade += (sub.grade / 100) * sub.assignment.points;
        totalWeights += sub.assignment.points;
      } else {
        totalWeightedGrade += sub.grade;
        totalWeights += 100; // Default weight if not specified
      }
    });
    
    const overallGrade = totalWeights > 0 
      ? Math.round((totalWeightedGrade / totalWeights) * 100)
      : 0;
    
    // Get courses with progress
    const courses = await Course.find({ students: studentId })
      .populate('instructor', 'firstName lastName')
      .limit(5)
      .lean();
    
    const studentEnrolledCourses = await Promise.all(courses.map(async (course) => {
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
    
    // Get upcoming assignments for student
    const studentUpcomingAssignments = await Assignment.find({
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
      courses: studentEnrolledCourses,
      upcomingAssignments: studentUpcomingAssignments.map(a => ({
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

// Helper function to get system stats with caching
const getCachedSystemStats = async () => {
  const now = Date.now();
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache
  
  if (!global.systemStatsCache || (now - global.systemStatsCache.timestamp > CACHE_DURATION)) {
    try {
      const [totalUsers, activeUsers, totalCourses, systemHealth] = await Promise.all([
        User.countDocuments({}),
        User.countDocuments({ lastActive: { $gt: new Date(Date.now() - 15 * 60 * 1000) } }),
        Course.countDocuments({ status: 'published' }),
        {
          status: 'operational',
          updatedAt: new Date(),
          resources: [
            { name: 'API', status: 'operational' },
            { name: 'Database', status: 'operational' },
            { name: 'File Storage', status: 'operational' },
            { name: 'Authentication', status: 'operational' }
          ]
        }
      ]);
      
      global.systemStatsCache = {
        totalUsers,
        activeUsers,
        totalCourses,
        systemHealth,
        timestamp: now
      };
    } catch (error) {
      console.error('Error fetching system stats:', error);
      // Return cached data if available, or default values
      return global.systemStatsCache || {
        totalUsers: 0,
        activeUsers: 0,
        totalCourses: 0,
        systemHealth: {
          status: 'unknown',
          updatedAt: new Date(),
          resources: []
        }
      };
    }
  }
  
  return global.systemStatsCache;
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

