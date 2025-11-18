// Application constants
module.exports = {
  // User roles
  ROLES: {
    ADMIN: 'admin',
    INSTRUCTOR: 'instructor',
    STUDENT: 'student'
  },

  // Course statuses
  COURSE_STATUS: {
    DRAFT: 'draft',
    PUBLISHED: 'published',
    ARCHIVED: 'archived'
  },

  // Assignment statuses
  ASSIGNMENT_STATUS: {
    DRAFT: 'draft',
    PUBLISHED: 'published',
    GRADED: 'graded'
  },

  // Submission statuses
  SUBMISSION_STATUS: {
    PENDING: 'pending',
    SUBMITTED: 'submitted',
    LATE: 'late',
    GRADED: 'graded'
  },

  // Quiz question types
  QUIZ_QUESTION_TYPES: {
    MULTIPLE_CHOICE: 'multiple_choice',
    TRUE_FALSE: 'true_false',
    SHORT_ANSWER: 'short_answer'
  },

  // Pagination defaults
  PAGINATION: {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100
  },

  // File upload limits (in bytes)
  UPLOAD_LIMITS: {
    PROFILE_IMAGE: 2 * 1024 * 1024, // 2MB
    COURSE_IMAGE: 5 * 1024 * 1024,  // 5MB
    ASSIGNMENT_FILE: 10 * 1024 * 1024 // 10MB
  },

  // Allowed file types
  ALLOWED_FILE_TYPES: {
    IMAGES: ['image/jpeg', 'image/png', 'image/gif'],
    DOCUMENTS: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain'
    ]
  },

  // Email templates
  EMAIL_TEMPLATES: {
    WELCOME: 'welcome',
    PASSWORD_RESET: 'password_reset',
    COURSE_ENROLLMENT: 'course_enrollment'
  },

  // API response status codes
  STATUS_CODES: {
    SUCCESS: 200,
    CREATED: 201,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    CONFLICT: 409,
    SERVER_ERROR: 500
  }
};