const express = require('express');
const router = express.Router();
const { check, body } = require('express-validator');
const { auth, permit } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const userCtrl = require('../controllers/user.controller');
const dashboardCtrl = require('../controllers/dashboard.controller');
const analyticsCtrl = require('../controllers/analytics.controller');
const { 
  getCoursesWithFilters,
  createCourse,
  updateCourse,
  deleteCourse,
  bulkUpdateCourses,
  exportCourses,
  getCourseStudents
} = require('../controllers/course.controller');
const { ROLES } = require('../config/constants');

// All admin routes require authentication and admin role
router.use(auth);
router.use(permit('admin'));

// ==============================
// DASHBOARD & ANALYTICS ROUTES
// ==============================

/**
 * @route   GET /api/v1/admin/dashboard
 * @desc    Get admin dashboard statistics and overview
 * @access  Private/Admin
 */
router.get('/dashboard', dashboardCtrl.getAdminDashboard);

/**
 * @route   GET /api/v1/admin/analytics
 * @desc    Get detailed analytics data
 * @access  Private/Admin
 */
router.get('/analytics', analyticsCtrl.getAdminAnalytics);

/**
 * @route   GET /api/v1/admin/activities
 * @desc    Get recent system activities
 * @access  Private/Admin
 * @query   {number} [limit=20] - Number of activities to return
 */
router.get(
  '/activities',
  [
    check('limit', 'Limit must be a positive integer')
      .optional()
      .isInt({ min: 1, max: 100 })
      .toInt()
  ],
  dashboardCtrl.getAdminActivities
);

// ==============================
// STUDENT MANAGEMENT ROUTES
// ==============================

/**
 * @route   GET /api/v1/admin/students
 * @desc    Get all students with filters and pagination
 * @access  Private/Admin
 * @query   {string} [q] - Search query
 * @query   {string} [status=all] - Filter by status (active, inactive, all)
 * @query   {number} [page=1] - Page number
 * @query   {number} [limit=20] - Items per page
 */
router.get(
  '/students',
  [
    check('page', 'Page must be a positive integer').optional().isInt({ min: 1 }),
    check('limit', 'Limit must be a positive integer').optional().isInt({ min: 1 }),
    check('status', 'Invalid status').optional().isIn(['active', 'inactive', 'all']),
  ],
  validate,
  userCtrl.listUsers
);

/**
 * @route   POST /api/v1/admin/students
 * @desc    Create a new student
 * @access  Private/Admin
 * @body    {string} firstName - Student's first name
 * @body    {string} lastName - Student's last name
 * @body    {string} email - Student's email
 * @body    {string} password - Student's password
 * @body    {string} [phone] - Student's phone number
 * @body    {boolean} [isActive=true] - Whether the student is active
 */
router.post(
  '/students',
  [
    check('firstName', 'First name is required').notEmpty(),
    check('lastName', 'Last name is required').notEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
    check('phone', 'Please include a valid phone number').optional().isMobilePhone(),
    check('isActive', 'isActive must be a boolean').optional().isBoolean(),
  ],
  validate,
  userCtrl.createUser
);

/**
 * @route   GET /api/v1/admin/students/export
 * @desc    Export students data
 * @access  Private/Admin
 * @query   {string} [format=csv] - Export format (csv, excel)
 * @query   {string} [status=all] - Filter by status (active, inactive, all)
 */
router.get(
  '/students/export',
  [
    check('format', 'Invalid export format').optional().isIn(['csv', 'excel']),
    check('status', 'Invalid status').optional().isIn(['active', 'inactive', 'all']),
  ],
  validate,
  userCtrl.exportUsers
);

/**
 * @route   PUT /api/v1/admin/students/:id
 * @desc    Update a student
 * @access  Private/Admin
 * @param   {string} id - Student ID
 * @body    {string} [firstName] - Student's first name
 * @body    {string} [lastName] - Student's last name
 * @body    {string} [email] - Student's email
 * @body    {string} [phone] - Student's phone number
 * @body    {boolean} [isActive] - Whether the student is active
 */
router.put(
  '/students/:id',
  [
    check('id', 'Invalid student ID').isMongoId(),
    check('email', 'Please include a valid email').optional().isEmail(),
    check('phone', 'Please include a valid phone number').optional().isMobilePhone(),
    check('isActive', 'isActive must be a boolean').optional().isBoolean(),
  ],
  validate,
  userCtrl.updateUser
);

/**
 * @route   DELETE /api/v1/admin/students/:id
 * @desc    Delete a student
 * @access  Private/Admin
 * @param   {string} id - Student ID
 */
router.delete(
  '/students/:id',
  [
    check('id', 'Invalid student ID').isMongoId(),
  ],
  validate,
  userCtrl.deleteUser
);

// ==============================
// STUDENT MANAGEMENT ROUTES
// ==============================

/**
 * @route   GET /api/v1/admin/students
 * @desc    Get all students with filters and pagination
 * @access  Private/Admin
 * @query   {string} [q] - Search query
 * @query   {string} [status=all] - Filter by status (active, inactive, all)
 * @query   {number} [page=1] - Page number
 * @query   {number} [limit=20] - Items per page
 */
router.get(
  '/students',
  [
    check('page', 'Page must be a positive integer').optional().isInt({ min: 1 }),
    check('limit', 'Limit must be a positive integer').optional().isInt({ min: 1 }),
    check('status', 'Invalid status').optional().isIn(['active', 'inactive', 'all']),
  ],
  validate,
  userCtrl.listStudents
);

/**
 * @route   POST /api/v1/admin/students
 * @desc    Create a new student
 * @access  Private/Admin
 * @body    {string} firstName - Student's first name
 * @body    {string} lastName - Student's last name
 * @body    {string} email - Student's email
 * @body    {string} password - Student's password
 * @body    {string} [phone] - Student's phone number
 * @body    {boolean} [isActive=true] - Whether the student is active
 */
router.post(
  '/students',
  [
    check('firstName', 'First name is required').notEmpty(),
    check('lastName', 'Last name is required').notEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
    check('phone', 'Please include a valid phone number').optional().isMobilePhone(),
    check('isActive', 'isActive must be a boolean').optional().isBoolean(),
  ],
  validate,
  userCtrl.createStudent
);

/**
 * @route   GET /api/v1/admin/students/export
 * @desc    Export students data
 * @access  Private/Admin
 * @query   {string} [format=csv] - Export format (csv, excel)
 * @query   {string} [status=all] - Filter by status (active, inactive, all)
 */
router.get(
  '/students/export',
  [
    check('format', 'Invalid export format').optional().isIn(['csv', 'excel']),
    check('status', 'Invalid status').optional().isIn(['active', 'inactive', 'all']),
  ],
  validate,
  userCtrl.exportStudents
);

/**
 * @route   PUT /api/v1/admin/students/:id
 * @desc    Update a student
 * @access  Private/Admin
 * @param   {string} id - Student ID
 * @body    {string} [firstName] - Student's first name
 * @body    {string} [lastName] - Student's last name
 * @body    {string} [email] - Student's email
 * @body    {string} [phone] - Student's phone number
 * @body    {boolean} [isActive] - Whether the student is active
 */
router.put(
  '/students/:id',
  [
    check('id', 'Invalid student ID').isMongoId(),
    check('email', 'Please include a valid email').optional().isEmail(),
    check('phone', 'Please include a valid phone number').optional().isMobilePhone(),
    check('isActive', 'isActive must be a boolean').optional().isBoolean(),
  ],
  validate,
  userCtrl.updateUser
);

/**
 * @route   DELETE /api/v1/admin/students/:id
 * @desc    Delete a student
 * @access  Private/Admin
 * @param   {string} id - Student ID
 */
router.delete(
  '/students/:id',
  [
    check('id', 'Invalid student ID').isMongoId(),
  ],
  validate,
  userCtrl.deleteUser
);

// ==============================
// USER MANAGEMENT ROUTES
// ==============================

/**
 * @route   GET /api/v1/admin/users
 * @desc    Get all users with filtering and pagination
 * @access  Private/Admin
 * @query   {number} [page=1] - Page number
 * @query   {number} [limit=10] - Items per page
 * @query   {string} [role] - Filter by role (student, teacher, admin)
 * @query   {string} [status] - Filter by status (active, inactive)
 * @query   {string} [search] - Search term (name, email)
 * @query   {string} [sortBy=createdAt] - Field to sort by
 * @query   {string} [sortOrder=desc] - Sort order (asc, desc)
 * @query   {string} [startDate] - Filter users created after this date
 * @query   {string} [endDate] - Filter users created before this date
 */
router.get(
  '/users',
  [
    check('page', 'Page must be a positive integer')
      .optional()
      .isInt({ min: 1 })
      .toInt(),
    check('limit', 'Limit must be a positive integer')
      .optional()
      .isInt({ min: 1, max: 100 })
      .toInt(),
    check('role', 'Invalid role')
      .optional()
      .isIn(['student', 'teacher', 'admin']),
    check('status', 'Invalid status')
      .optional()
      .isIn(['active', 'inactive']),
    check('sortBy', 'Invalid sort field')
      .optional()
      .isIn(['firstName', 'lastName', 'email', 'role', 'createdAt', 'lastLogin']),
    check('sortOrder', 'Invalid sort order')
      .optional()
      .isIn(['asc', 'desc']),
    check('startDate', 'Invalid start date')
      .optional()
      .isISO8601(),
    check('endDate', 'Invalid end date')
      .optional()
      .isISO8601()
      .custom((value, { req }) => {
        if (req.query.startDate && new Date(value) < new Date(req.query.startDate)) {
          throw new Error('End date must be after start date');
        }
        return true;
      }),
  ],
  validate,
  userCtrl.getAllUsersWithFilters
);

/**
 * @route   POST /api/v1/admin/users
 * @desc    Create a new user
 * @access  Private/Admin
 * @body    {string} firstName - User's first name
 * @body    {string} lastName - User's last name
 * @body    {string} email - User's email
 * @body    {string} password - User's password
 * @body    {string} role - User's role (student, instructor, admin)
 * @body    {string} [phone] - User's phone number
 * @body    {boolean} [isActive=true] - Whether the user is active
 */
router.post(
  '/users',
  [
    check('firstName', 'First name is required').trim().notEmpty(),
    check('lastName', 'Last name is required').trim().notEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Please enter a password with 6 or more characters').isLength({ min: 6 }),
    check('role', 'Role is required').isIn(['student', 'instructor', 'admin']),
    check('phone', 'Please include a valid phone number').optional().isMobilePhone(),
    check('isActive', 'isActive must be a boolean').optional().isBoolean()
  ],
  validate,
  userCtrl.createUser
);

/**
 * @route   GET /api/v1/admin/users/:id
 * @desc    Get user by ID
 * @access  Private/Admin
 * @param   {string} id - User ID
 */
router.get(
  '/users/:id',
  [
    check('id', 'Invalid user ID').isMongoId()
  ],
  validate,
  userCtrl.getUserById
);

/**
 * @route   PUT /api/v1/admin/users/:id
 * @desc    Update user by ID
 * @access  Private/Admin
 * @param   {string} id - User ID
 * @body    {string} [firstName] - User's first name
 * @body    {string} [lastName] - User's last name
 * @body    {string} [email] - User's email
 * @body    {string} [role] - User's role
 * @body    {string} [phone] - User's phone number
 * @body    {boolean} [isActive] - Whether the user is active
 */
router.put(
  '/users/:id',
  [
    check('id', 'Invalid user ID').isMongoId(),
    check('firstName', 'First name cannot be empty').optional().trim().notEmpty(),
    check('lastName', 'Last name cannot be empty').optional().trim().notEmpty(),
    check('email', 'Please include a valid email').optional().isEmail(),
    check('role', 'Invalid role').optional().isIn(['student', 'instructor', 'admin']),
    check('phone', 'Please include a valid phone number').optional().isMobilePhone(),
    check('isActive', 'isActive must be a boolean').optional().isBoolean()
  ],
  validate,
  userCtrl.updateUser
);

/**
 * @route   DELETE /api/v1/admin/users/:id
 * @desc    Delete user by ID
 * @access  Private/Admin
 * @param   {string} id - User ID
 */
router.delete(
  '/users/:id',
  [
    check('id', 'Invalid user ID').isMongoId()
  ],
  validate,
  userCtrl.deleteUser
);

/**
 * @route   GET /api/v1/admin/users
 * @desc    Get all users with filters and pagination
 * @access  Private/Admin
 * @query   {number} [page=1] - Page number
 * @query   {number} [limit=10] - Items per page
 * @query   {string} [role] - Filter by role (student, instructor, admin)
 * @query   {string} [status] - Filter by status (active, inactive)
 * @query   {string} [search] - Search by name or email
 * @query   {string} [sortBy=createdAt] - Field to sort by
 * @query   {string} [sortOrder=desc] - Sort order (asc, desc)
 * @query   {string} [startDate] - Start date for filtering (ISO format)
 * @query   {string} [endDate] - End date for filtering (ISO format)
 */
router.get(
  '/users',
  [
    check('page').optional().isInt({ min: 1 }),
    check('limit').optional().isInt({ min: 1, max: 100 }),
    check('role').optional().isIn(['student', 'instructor', 'admin']),
    check('status').optional().isIn(['active', 'inactive']),
    check('sortOrder').optional().isIn(['asc', 'desc']),
    check('startDate').optional().isISO8601(),
    check('endDate').optional().isISO8601()
  ],
  validate,
  userCtrl.getAllUsersWithFilters
);

/**
 * @route   POST /api/v1/admin/users/bulk-update
 * @desc    Bulk update users
 * @access  Private/Admin
 * @body    {string[]} userIds - Array of user IDs to update
 * @body    {Object} updates - Fields to update
 */
router.post(
  '/users/bulk-update',
  [
    check('userIds', 'User IDs are required').isArray({ min: 1 }),
    check('userIds.*', 'Invalid user ID').isMongoId(),
    check('updates', 'Updates must be an object').isObject()
  ],
  validate,
  userCtrl.bulkUpdateUsers
);

/**
 * @route   POST /api/v1/admin/users/bulk-delete
 * @desc    Bulk delete users
 * @access  Private/Admin
 * @body    {string[]} userIds - Array of user IDs to delete
 */
router.post(
  '/users/bulk-delete',
  [
    check('userIds', 'User IDs are required').isArray({ min: 1 }),
    check('userIds.*', 'Invalid user ID').isMongoId()
  ],
  validate,
  userCtrl.bulkDeleteUsers
);

/**
 * @route   GET /api/v1/admin/users/export
 * @desc    Export users to CSV or Excel
 * @access  Private/Admin
 * @query   {string} [format=csv] - Export format (csv, excel)
 */
router.get(
  '/users/export',
  [
    check('format', 'Invalid export format').optional().isIn(['csv', 'excel'])
  ],
  validate,
  userCtrl.exportUsers
);

// ==============================
// COURSE MANAGEMENT ROUTES
// ==============================

/**
 * @route   GET /api/v1/admin/courses
 * @desc    Get all courses with filtering and pagination
 * @access  Private/Admin
 * @query   {number} [page=1] - Page number
 * @query   {number} [limit=10] - Items per page
 * @query   {string} [status] - Filter by status (draft, published, archived)
 * @query   {string} [instructor] - Filter by instructor ID
 * @query   {string} [category] - Filter by category ID
 * @query   {string} [search] - Search term (title, description)
 * @query   {string} [sortBy=createdAt] - Field to sort by
 * @query   {string} [sortOrder=desc] - Sort order (asc, desc)
 */
router.get(
  '/courses',
  [
    check('page', 'Page must be a positive integer')
      .optional()
      .isInt({ min: 1 })
      .toInt(),
    check('limit', 'Limit must be a positive integer')
      .optional()
      .isInt({ min: 1, max: 100 })
      .toInt(),
    check('status', 'Invalid status')
      .optional()
      .isIn(['draft', 'published', 'archived']),
    check('instructor', 'Invalid instructor ID')
      .optional()
      .isMongoId(),
    check('category', 'Invalid category ID')
      .optional()
      .isMongoId(),
    check('sortBy', 'Invalid sort field')
      .optional()
      .isIn(['title', 'price', 'enrollmentCount', 'rating', 'createdAt', 'updatedAt']),
    check('sortOrder', 'Invalid sort order')
      .optional()
      .isIn(['asc', 'desc'])
  ],
  validate,
  getCoursesWithFilters
);

/**
 * @route   POST /api/v1/admin/courses
 * @desc    Create a new course
 * @access  Private/Admin
 * @body    {string} title - Course title
 * @body    {string} description - Course description
 * @body    {string} instructor - Instructor ID
 * @body    {string[]} categories - Array of category IDs
 * @body    {number} price - Course price
 * @body    {string} [status=draft] - Course status (draft, published, archived)
 * @body    {string} [thumbnail] - URL to course thumbnail
 * @body    {Object} [metadata] - Additional course metadata
 */
router.post(
  '/courses',
  [
    check('title', 'Title is required').trim().notEmpty(),
    check('description', 'Description is required').trim().notEmpty(),
    check('instructor', 'Instructor is required').isMongoId(),
    check('categories', 'Categories must be an array').optional().isArray(),
    check('categories.*', 'Invalid category ID').optional().isMongoId(),
    check('price', 'Price must be a positive number').isFloat({ min: 0 }),
    check('status', 'Invalid status')
      .optional()
      .isIn(['draft', 'published', 'archived']),
    check('thumbnail', 'Invalid thumbnail URL').optional().isURL(),
    check('metadata', 'Metadata must be an object').optional().isObject()
  ],
  validate,
  createCourse
);

/**
 * @route   GET /api/v1/admin/courses/:id
 * @desc    Get course by ID
 * @access  Private/Admin
 * @param   {string} id - Course ID
 */
router.get(
  '/courses/:id',
  [
    check('id', 'Invalid course ID').isMongoId()
  ],
  validate,
  getCoursesWithFilters
);

/**
 * @route   PUT /api/v1/admin/courses/:id
 * @desc    Update course by ID
 * @access  Private/Admin
 * @param   {string} id - Course ID
 * @body    {string} [title] - Course title
 * @body    {string} [description] - Course description
 * @body    {string} [instructor] - Instructor ID
 * @body    {string[]} [categories] - Array of category IDs
 * @body    {number} [price] - Course price
 * @body    {string} [status] - Course status (draft, published, archived)
 * @body    {string} [thumbnail] - URL to course thumbnail
 * @body    {Object} [metadata] - Additional course metadata
 */
router.put(
  '/courses/:id',
  [
    check('id', 'Invalid course ID').isMongoId(),
    check('title', 'Title cannot be empty').optional().trim().notEmpty(),
    check('description', 'Description cannot be empty').optional().trim().notEmpty(),
    check('instructor', 'Invalid instructor ID').optional().isMongoId(),
    check('categories', 'Categories must be an array').optional().isArray(),
    check('categories.*', 'Invalid category ID').optional().isMongoId(),
    check('price', 'Price must be a positive number').optional().isFloat({ min: 0 }),
    check('status', 'Invalid status')
      .optional()
      .isIn(['draft', 'published', 'archived']),
    check('thumbnail', 'Invalid thumbnail URL').optional().isURL(),
    check('metadata', 'Metadata must be an object').optional().isObject()
  ],
  validate,
  updateCourse
);

/**
 * @route   DELETE /api/v1/admin/courses/:id
 * @desc    Delete course by ID
 * @access  Private/Admin
 * @param   {string} id - Course ID
 */
router.delete(
  '/courses/:id',
  [
    check('id', 'Invalid course ID').isMongoId()
  ],
  validate,
  deleteCourse
);

/**
 * @route   GET /api/v1/admin/courses/:id/students
 * @desc    Get students enrolled in a course
 * @access  Private/Admin
 * @param   {string} id - Course ID
 * @query   {number} [page=1] - Page number
 * @query   {number} [limit=20] - Items per page
 */
router.get(
  '/courses/:id/students',
  [
    check('id', 'Invalid course ID').isMongoId(),
    check('page', 'Page must be a positive integer')
      .optional()
      .isInt({ min: 1 })
      .toInt(),
    check('limit', 'Limit must be a positive integer')
      .optional()
      .isInt({ min: 1, max: 100 })
      .toInt()
  ],
  validate,
  getCourseStudents
);

/**
 * @route   POST /api/v1/admin/courses/bulk-update
 * @desc    Bulk update courses
 * @access  Private/Admin
 * @body    {string[]} courseIds - Array of course IDs to update
 * @body    {Object} updates - Fields to update
 */
router.post(
  '/courses/bulk-update',
  [
    check('courseIds', 'Course IDs are required').isArray({ min: 1 }),
    check('courseIds.*', 'Invalid course ID').isMongoId(),
    check('updates', 'Updates must be an object').isObject()
  ],
  validate,
  bulkUpdateCourses
);

/**
 * @route   GET /api/v1/admin/courses/export
 * @desc    Export courses data
 * @access  Private/Admin
 * @query   {string} [format=csv] - Export format (csv, excel)
 */
router.get(
  '/courses/export',
  [
    check('format', 'Invalid export format').optional().isIn(['csv', 'excel']),
    check('startDate', 'Invalid start date')
      .optional()
      .isISO8601(),
    check('endDate', 'Invalid end date')
      .optional()
      .isISO8601()
  ],
  validate,
  exportCourses
);

/**
 * @route   POST /api/v1/admin/users
 * @desc    Create a new user (admin only)
 * @access  Private/Admin
 * @body    {string} firstName - User's first name
 * @body    {string} lastName - User's last name
 * @body    {string} email - User's email
 * @body    {string} password - User's password
 * @body    {string} role - User's role (student, instructor, admin)
 * @body    {string} [phone] - User's phone number
 * @body    {boolean} [isActive=true] - Whether the user is active
 */
router.post(
  '/users',
  [
    check('firstName', 'First name is required').trim().notEmpty(),
    check('lastName', 'Last name is required').trim().notEmpty(),
    check('email', 'Please include a valid email').isEmail(),
    check('password', 'Password must be at least 8 characters').isLength({ min: 8 }),
    check('role', 'Valid role is required').isIn(['student', 'instructor', 'admin']),
    check('phone', 'Please include a valid phone number').optional().isMobilePhone(),
    check('isActive', 'isActive must be a boolean').optional().isBoolean()
  ],
  validate,
  userCtrl.createUser
);

/**
 * @route   POST /api/v1/admin/courses
 * @desc    Create a new course (admin only)
 * @access  Private/Admin
 * @body    {string} title - Course title
 * @body    {string} description - Course description
 * @body    {string} instructorId - ID of the instructor
 * @body    {string} [category] - Course category
 * @body    {number} [price] - Course price
 * @body    {string} [status=draft] - Course status (draft, published, archived)
 */
router.post(
  '/courses',
  [
    check('title', 'Title is required')
      .trim()
      .notEmpty(),
    check('description', 'Description is required')
      .trim()
      .notEmpty(),
    check('instructorId', 'Instructor ID is required')
      .isMongoId(),
    check('price', 'Price must be a positive number')
      .optional()
      .isFloat({ min: 0 }),
    check('status', 'Invalid status')
      .optional()
      .isIn(['draft', 'published', 'archived'])
  ],
  validate,
  createCourse
);

// ==============================
// SYSTEM SETTINGS ROUTES
// ==============================

/**
 * @route   GET /api/v1/admin/settings
 * @desc    Get system settings
 * @access  Private/Admin
 */
router.get('/settings', (req, res) => {
  // TODO: Implement system settings retrieval
  res.json({
    siteName: 'LMS Platform',
    maintenanceMode: false,
    registrationEnabled: true,
    maxFileSize: 10, // MB
    allowedFileTypes: ['jpg', 'jpeg', 'png', 'pdf', 'doc', 'docx', 'ppt', 'pptx']
  });
});

/**
 * @route   PUT /api/v1/admin/settings
 * @desc    Update system settings
 * @access  Private/Admin
 */
router.put(
  '/settings',
  [
    check('siteName', 'Site name is required')
      .optional()
      .trim()
      .notEmpty(),
    check('maintenanceMode', 'Maintenance mode must be a boolean')
      .optional()
      .isBoolean(),
    check('registrationEnabled', 'Registration enabled must be a boolean')
      .optional()
      .isBoolean(),
    check('maxFileSize', 'Max file size must be a positive number')
      .optional()
      .isInt({ min: 1 })
  ],
  validate,
  userCtrl.updateUser
);

router.delete(
  '/users/:id',
  [check('id', 'Invalid user ID').isMongoId()],
  userCtrl.deleteUser
);

// Bulk Operations
router.post(
  '/users/bulk/update',
  [
    check('userIds', 'User IDs are required').isArray({ min: 1 }),
    check('userIds.*', 'Invalid user ID').isMongoId(),
    check('updateData.role', 'Invalid role').optional().isIn(['student', 'instructor', 'admin']),
    check('updateData.status', 'Invalid status').optional().isIn(['active', 'inactive'])
  ],
  userCtrl.bulkUpdateUsers
);

router.post(
  '/users/bulk/delete',
  [
    check('userIds', 'User IDs are required').isArray({ min: 1 }),
    check('userIds.*', 'Invalid user ID').isMongoId()
  ],
  userCtrl.bulkDeleteUsers
);

// Export & Reports
router.get(
  '/users/export',
  [
    check('format', 'Invalid export format').optional().isIn(['csv', 'excel']),
    check('role', 'Invalid role').optional().isIn(['student', 'instructor', 'admin']),
    check('status', 'Invalid status').optional().isIn(['active', 'inactive']),
    check('startDate', 'Invalid start date').optional().isISO8601(),
    check('endDate', 'Invalid end date').optional().isISO8601()
  ],
  userCtrl.exportUsers
);

// Statistics
router.get(
  '/stats/users',
  userCtrl.getUserStats
);

// Reports
router.get(
  '/reports',
  [
    check('type', 'Report type is required').isIn(['users', 'activities', 'enrollments']),
    check('startDate', 'Start date is required').isISO8601(),
    check('endDate', 'End date is required').isISO8601()
  ],
  analyticsCtrl.generateReport
);

module.exports = router;

