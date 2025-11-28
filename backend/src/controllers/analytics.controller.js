const Analytics = require('../models/analytics.model');
const { success } = require('../utils/response');

// Note: Mongoose models (User, Course, Enrollment) are imported inside the functions
// to prevent circular dependency issues during server startup. This is preserved.

const analyticsController = {
    // Get instructor analytics
    getInstructorAnalytics: async (req, res, next) => {
        try {
            const Course = require('../models/course.model');
            const Enrollment = require('../models/enrollment.model');
            const User = require('../models/user.model');
            
            const instructorId = req.user._id;
            console.log('Fetching analytics for instructor:', instructorId);
            
            // Get instructor's courses - handle both ObjectId and string IDs
            const courses = await Course.find({
                $or: [
                    { instructor: instructorId },
                    { instructor: instructorId.toString() }
                ]
            });
            
            console.log(`Found ${courses.length} courses for instructor`);
            
            const courseIds = courses.map(course => course._id);
            
            // Get all enrollments for instructor's courses
            const enrollments = await Enrollment.find({ 
                course: { $in: courseIds },
                status: { $in: ['enrolled', 'completed'] }
            });
            
            // Get unique student count
            const studentCount = new Set(enrollments.map(e => e.student.toString())).size;
            
            // Calculate total revenue from completed enrollments
            const completedEnrollments = enrollments.filter(e => e.status === 'completed');
            const totalRevenue = completedEnrollments.reduce((sum, enrollment) => {
                return sum + (enrollment.amountPaid || 0);
            }, 0);
            
            // Get recent activities (last 5)
            const recentActivities = await Analytics.find({
                $or: [
                    { 'metadata.instructorId': instructorId },
                    { 'metadata.courseId': { $in: courseIds } }
                ]
            })
            .sort({ createdAt: -1 })
            .limit(5)
            .lean();
            
            // Get student count per course
            const courseStats = await Promise.all(courses.map(async (course) => {
                const courseEnrollments = enrollments.filter(e => 
                    e.course.toString() === course._id.toString()
                );
                
                const completed = courseEnrollments.filter(e => e.status === 'completed').length;
                const inProgress = courseEnrollments.length - completed;
                
                // Calculate average progress for the course
                const totalProgress = courseEnrollments.reduce((sum, e) => sum + (e.progress || 0), 0);
                const avgProgress = courseEnrollments.length > 0 
                    ? Math.round(totalProgress / courseEnrollments.length) 
                    : 0;
                
                return {
                    id: course._id,
                    title: course.title,
                    totalStudents: courseEnrollments.length,
                    completedStudents: completed,
                    inProgressStudents: inProgress,
                    avgProgress,
                    revenue: courseEnrollments.reduce((sum, e) => sum + (e.amountPaid || 0), 0),
                    status: course.status
                };
            }));
            
            // Calculate overall stats
            const totalCourses = courses.length;
            const activeCourses = courses.filter(c => c.status === 'published').length;
            const completionRate = totalCourses > 0 
                ? Math.round((courseStats.filter(c => c.avgProgress >= 90).length / totalCourses) * 100) 
                : 0;
            
            success(res, {
                stats: {
                    totalCourses,
                    activeCourses,
                    totalStudents: studentCount,
                    completionRate,
                    totalRevenue,
                    avgRating: 0, // Will be updated if you have a rating system
                    lastUpdated: new Date()
                },
                recentActivities,
                courses: courseStats,
                chartData: {
                    labels: courseStats.map(c => c.title),
                    students: courseStats.map(c => c.totalStudents),
                    revenue: courseStats.map(c => c.revenue)
                }
            });
        } catch (err) {
            console.error('Get instructor analytics error:', err);
            next(err);
        }
    },
    track: async (req, res, next) => {
        try {
            const { key, value } = req.body;
            if (!key || value === undefined) {
                return res.status(400).json({ success: false, message: 'Key and value are required' });
            }

            const doc = await Analytics.create({ key, value });
            success(res, doc, 201);
        } catch (err) {
            console.error('Analytics track error:', err);
            next(err);
        }
    },

    list: async (req, res, next) => {
        try {
            const { page = 1, limit = 100 } = req.query;
            const data = await Analytics.find()
                .sort({ createdAt: -1 })
                .skip((page - 1) * limit)
                .limit(parseInt(limit));

            success(res, data);
        } catch (err) {
            console.error('Analytics list error:', err);
            next(err);
        }
    },

    // Admin Analytics
    getAdminAnalytics: async (req, res, next) => {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({ success: false, message: 'Access denied' });
            }

            const User = require('../models/user.model');
            const Course = require('../models/course.model');

            // User growth data (last 6 months)
            const userGrowth = [];
            for (let i = 5; i >= 0; i--) {
                const monthStart = new Date();
                monthStart.setMonth(monthStart.getMonth() - i);
                monthStart.setDate(1);
                monthStart.setHours(0, 0, 0, 0);

                const monthEnd = new Date(monthStart);
                monthEnd.setMonth(monthEnd.getMonth() + 1);

                const count = await User.countDocuments({
                    createdAt: { $gte: monthStart, $lt: monthEnd }
                });

                userGrowth.push({
                    month: monthStart.toLocaleString('default', { month: 'short' }),
                    users: count
                });
            }

            // Course engagement
            const courseEngagement = await Course.aggregate([
                {
                    $project: {
                        title: 1,
                        studentCount: { $size: { $ifNull: ['$students', []] } }
                    }
                },
                { $sort: { studentCount: -1 } },
                { $limit: 5 }
            ]);

            success(res, {
                userGrowth,
                courseEngagement,
                totalUsers: await User.countDocuments(),
                totalCourses: await Course.countDocuments(),
                activeUsers: await User.countDocuments({ isActive: true })
            });
        } catch (err) {
            console.error('List activities error:', err);
            next(err);
        }
    },

    // Instructor Analytics (was incorrectly named getAdminAnalytics)
    getInstructorAnalytics: async (req, res, next) => {
        try {
            const Course = require('../models/course.model');
            const courses = await Course.find({ instructor: req.user._id })
                .populate('students', 'firstName lastName email')
                .lean();

            const analytics = {
                totalCourses: courses.length,
                totalStudents: courses.reduce((sum, course) => sum + (course.students?.length || 0), 0),
                averageStudentsPerCourse: courses.length > 0
                    ? courses.reduce((sum, course) => sum + (course.students?.length || 0), 0) / courses.length
                    : 0,
                courses: courses.map(course => ({
                    id: course._id,
                    title: course.title,
                    studentCount: course.students?.length || 0
                }))
            };

            success(res, analytics);
        } catch (err) {
            console.error('Get Instructor Analytics Error:', err);
            next(err);
        }
    },

    // Generate Report
    generateReport: async (req, res, next) => {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({ success: false, message: 'Access denied' });
            }

            try {
                const analyticsService = require('../services/analytics.service');
                const report = await analyticsService.generateReport();
                
                if (report.error) {
                    throw new Error(report.error);
                }

                // The success helper will wrap the data in { success: true, data: ... }
                success(res, report.data || {});
            } catch (err) {
                console.error('Error in generateReport controller:', err);
                res.status(500).json({
                    success: false,
                    message: 'Failed to generate report',
                    error: err.message
                });
            }
        } catch (err) {
            console.error('Generate Report Error:', err);
            next(err);
        }
    },

    // Instructor Stats
    getInstructorStats: async (req, res, next) => {
        try {
            const Course = require('../models/course.model');
            const User = require('../models/user.model');
            const Enrollment = require('../models/enrollment.model');

            // Get instructor's courses
            const courses = await Course.find({ instructor: req.user._id });
            const courseIds = courses.map(course => course._id);

            // Get total students across all courses
            const totalStudents = await Enrollment.countDocuments({
                course: { $in: courseIds },
                status: 'enrolled'
            });

            // Get recent enrollments (last 30 days)
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

            const recentEnrollments = await Enrollment.countDocuments({
                course: { $in: courseIds },
                status: 'enrolled',
                enrolledAt: { $gte: thirtyDaysAgo }
            });

            // Calculate completion rate
            const completedCourses = await Enrollment.countDocuments({
                course: { $in: courseIds },
                status: 'completed'
            });

            const completionRate = totalStudents > 0
                ? Math.round((completedCourses / totalStudents) * 100)
                : 0;

            // Get average rating (if you have a rating system)
            const coursesWithRatings = await Course.aggregate([
                { $match: { _id: { $in: courseIds } } },
                {
                    $group: {
                        _id: null,
                        avgRating: { $avg: "$rating" },
                        totalRatings: { $sum: "$ratingCount" }
                    }
                }
            ]);

            const stats = {
                totalCourses: courses.length,
                totalStudents,
                recentEnrollments,
                completionRate,
                averageRating: coursesWithRatings[0]?.avgRating?.toFixed(1) || 0,
                totalRatings: coursesWithRatings[0]?.totalRatings || 0,
                lastUpdated: new Date()
            };

            success(res, stats);
        } catch (err) {
            console.error('Get instructor stats error:', err);
            next(err);
        }
    },

    // Assuming you have getGradebook and getCourseGrades handlers 
    // that were used in instructor.routes.js but not defined here.
    // If they exist in another file, ignore these placeholders.
    getGradebook: async (req, res, next) => {
        // Placeholder implementation
        res.json({ success: true, message: "Gradebook data accessed." });
    },

    getCourseGrades: async (req, res, next) => {
        // Placeholder implementation
        const { courseId } = req.params;
        res.json({ success: true, message: `Course grades for ${courseId} accessed.` });
    }
};

// Final Export: This is the fix for the TypeError.
module.exports = analyticsController;