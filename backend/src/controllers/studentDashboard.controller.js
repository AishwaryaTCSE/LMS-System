const Course = require('../models/course.model');
const Assignment = require('../models/assignment.model');
const Quiz = require('../models/quiz.model');
const Submission = require('../models/submission.model');
const Activity = require('../models/activity.model');
const Progress = require('../models/progress.model');
const { success, error } = require('../utils/response');

// Calculate grade based on percentage
const calculateGrade = (percentage) => {
  if (percentage >= 97) return 'A+';
  if (percentage >= 90) return 'A';
  if (percentage >= 85) return 'A-';
  if (percentage >= 80) return 'B+';
  if (percentage >= 75) return 'B';
  if (percentage >= 70) return 'B-';
  if (percentage >= 60) return 'C';
  return 'F';
};

// Get student dashboard data
exports.getStudentDashboard = async (req, res) => {
  try {
    const studentId = req.user._id;
    if (!studentId) {
      return res.status(400).json({
        success: false,
        message: 'Student ID is required'
      });
    }

    const today = new Date();
    const oneWeekFromNow = new Date(today);
    oneWeekFromNow.setDate(today.getDate() + 7);

    // Get student's enrolled courses first
    const enrolledCourses = await Course.find({ 
      students: studentId, 
      status: 'published' 
    })
    .select('title instructor description thumbnail')
    .populate('instructor', 'firstName lastName')
    .lean();

    if (!enrolledCourses || enrolledCourses.length === 0) {
      return res.status(200).json({
        success: true,
        message: 'No enrolled courses found',
        data: {
          enrolledCourses: [],
          pendingAssignments: [],
          upcomingQuizzes: [],
          recentActivities: [],
          averageGrade: null,
          upcomingDeadlines: []
        }
      });
    }

    const courseIds = enrolledCourses.map(course => course._id);

    // Fetch remaining data in parallel
    const [pendingAssignments, upcomingQuizzes, recentActivities, submissions] = await Promise.all([
      // Get pending assignments
      Assignment.find({
        'submissions.student': { $ne: studentId },
        dueDate: { $gt: today },
        course: { $in: courseIds }
      })
        .select('title course dueDate')
        .populate('course', 'title')
        .sort({ dueDate: 1 })
        .limit(5)
        .lean()
        .catch(() => []),

      // Get upcoming quizzes
      Quiz.find({
        course: { $in: courseIds },
        endDate: { $gt: today }
      })
        .select('title course startDate endDate')
        .populate('course', 'title')
        .sort({ startDate: 1 })
        .limit(5)
        .lean()
        .catch(() => []),

      // Get recent activities
      Activity.find({ user: studentId })
        .sort({ createdAt: -1 })
        .limit(10)
        .lean()
        .catch(() => []),

      // Get all submissions for grade calculation
      Submission.find({ student: studentId })
        .select('assignment grade')
        .populate('assignment', 'maxPoints')
        .lean()
        .catch(() => [])
    ]);

    // Calculate average grade
    let totalGrade = 0;
    let totalWeight = 0;
    
    if (submissions && submissions.length > 0) {
      submissions.forEach(submission => {
        if (submission && submission.grade !== undefined && 
            submission.assignment && submission.assignment.maxPoints) {
          const gradePercentage = (submission.grade / submission.assignment.maxPoints) * 100;
          totalGrade += gradePercentage;
          totalWeight++;
        }
      });
    }
    
    const averageGrade = totalWeight > 0 ? Math.round((totalGrade / totalWeight) * 100) / 100 : 0;

    // Get upcoming deadlines (assignments + quizzes)
    const upcomingDeadlines = [
      ...(pendingAssignments || []).map(a => ({
        type: 'assignment',
        title: a.title,
        course: a.course?.title || 'No Course',
        dueDate: a.dueDate
      })),
      ...(upcomingQuizzes || []).map(q => ({
        type: 'quiz',
        title: q.title,
        course: q.course?.title || 'No Course',
        dueDate: q.endDate
      }))
    ].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate)).slice(0, 5);

    // Prepare response
    const dashboardData = {
      enrolledCourses: enrolledCourses || [],
      pendingAssignments: pendingAssignments || [],
      upcomingQuizzes: upcomingQuizzes || [],
      recentActivities: recentActivities || [],
      averageGrade: {
        percentage: averageGrade,
        letterGrade: calculateGrade(averageGrade)
      },
      upcomingDeadlines: upcomingDeadlines || []
    };

    res.status(200).json({
      success: true,
      message: 'Student dashboard data retrieved successfully',
      data: dashboardData
    });
  } catch (err) {
    console.error('Error in getStudentDashboard:', err);
    
    // Handle specific error types
    if (err.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid data format',
        error: err.message
      });
    }
    
    // Default error response
    res.status(500).json({
      success: false,
      message: 'An error occurred while processing your request',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

// Get student courses
exports.getStudentCourses = async (req, res) => {
  try {
    const studentId = req.user._id;
    const courses = await Course.find({ students: studentId })
      .select('title instructor description thumbnail lessons')
      .populate('instructor', 'firstName lastName')
      .populate('category', 'name')
      .lean();

    // Add progress for each course
    const coursesWithProgress = await Promise.all(courses.map(async (course) => {
      const totalLessons = course.lessons?.length || 0;
      const completedLessons = await Progress.countDocuments({
        student: studentId,
        course: course._id,
        completed: true
      });
      
      return {
        ...course,
        progress: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0
      };
    }));

    return success(res, 'Student courses retrieved successfully', coursesWithProgress);
  } catch (err) {
    console.error('Error in getStudentCourses:', err);
    return error(res, 'Failed to retrieve student courses', 500);
  }
};

// Get pending assignments for a student
exports.getPendingAssignments = async (req, res) => {
  try {
    const studentId = req.user._id;
    const today = new Date();

    const assignments = await Assignment.find({
      'submissions.student': { $ne: studentId },
      dueDate: { $gt: today },
      course: { $in: await Course.find({ students: studentId }).distinct('_id') }
    })
      .select('title course dueDate description')
      .populate('course', 'title')
      .sort('dueDate')
      .lean();

    return success(res, 'Pending assignments retrieved successfully', assignments);
  } catch (err) {
    console.error('Error in getPendingAssignments:', err);
    return error(res, 'Failed to retrieve pending assignments', 500);
  }
};

// Get upcoming quizzes for a student
exports.getUpcomingQuizzes = async (req, res) => {
  try {
    const studentId = req.user._id;
    const today = new Date();

    const quizzes = await Quiz.find({
      course: { $in: await Course.find({ students: studentId }).distinct('_id') },
      endDate: { $gt: today },
      'submissions.student': { $ne: studentId }
    })
      .select('title course startDate endDate duration')
      .populate('course', 'title')
      .sort('startDate')
      .lean();

    return success(res, 'Upcoming quizzes retrieved successfully', quizzes);
  } catch (err) {
    console.error('Error in getUpcomingQuizzes:', err);
    return error(res, 'Failed to retrieve upcoming quizzes', 500);
  }
};

// Get student's average grade
exports.getAverageGrade = async (req, res) => {
  try {
    const studentId = req.user._id;
    
    const submissions = await Submission.find({ 
      student: studentId,
      grade: { $exists: true }
    }).select('grade');

    const grades = submissions.map(sub => sub.grade);
    const averageGrade = grades.length > 0 
      ? grades.reduce((a, b) => a + b, 0) / grades.length 
      : null;

    return success(res, 'Average grade retrieved successfully', {
      averageGrade: averageGrade ? calculateGrade(averageGrade) : null,
      numericGrade: averageGrade
    });
  } catch (err) {
    console.error('Error in getAverageGrade:', err);
    return error(res, 'Failed to calculate average grade', 500);
  }
};

// Get recent activities for a student
exports.getRecentActivities = async (req, res) => {
  try {
    const studentId = req.user._id;
    const limit = parseInt(req.query.limit) || 10;

    const activities = await Activity.find({
      $or: [
        { 'target.student': studentId },
        { 'course.students': studentId }
      ]
    })
      .sort('-createdAt')
      .limit(limit)
      .populate('course', 'title')
      .populate('user', 'firstName lastName')
      .lean();

    return success(res, 'Recent activities retrieved successfully', activities);
  } catch (err) {
    console.error('Error in getRecentActivities:', err);
    return error(res, 'Failed to retrieve recent activities', 500);
  }
};

// Get upcoming deadlines (assignments + quizzes)
exports.getUpcomingDeadlines = async (req, res) => {
  try {
    const studentId = req.user._id;
    const today = new Date();
    const oneMonthFromNow = new Date();
    oneMonthFromNow.setMonth(today.getMonth() + 1);

    const [assignments, quizzes] = await Promise.all([
      // Get pending assignments
      Assignment.find({
        'submissions.student': { $ne: studentId },
        dueDate: { $gt: today, $lte: oneMonthFromNow },
        course: { $in: await Course.find({ students: studentId }).distinct('_id') }
      })
        .select('title course dueDate')
        .populate('course', 'title')
        .sort('dueDate')
        .lean(),

      // Get upcoming quizzes
      Quiz.find({
        course: { $in: await Course.find({ students: studentId }).distinct('_id') },
        endDate: { $gt: today, $lte: oneMonthFromNow },
        'submissions.student': { $ne: studentId }
      })
        .select('title course endDate')
        .populate('course', 'title')
        .sort('endDate')
        .lean()
    ]);

    // Combine and sort by due date
    const deadlines = [
      ...assignments.map(a => ({
        type: 'assignment',
        id: a._id,
        title: a.title,
        course: a.course.title,
        dueDate: a.dueDate,
        courseId: a.course._id
      })),
      ...quizzes.map(q => ({
        type: 'quiz',
        id: q._id,
        title: q.title,
        course: q.course.title,
        dueDate: q.endDate,
        courseId: q.course._id
      }))
    ].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));

    return success(res, 'Upcoming deadlines retrieved successfully', deadlines);
  } catch (err) {
    console.error('Error in getUpcomingDeadlines:', err);
    return error(res, 'Failed to retrieve upcoming deadlines', 500);
  }
};