const express = require('express');
const router = express.Router();
const messageCtrl = require('../controllers/message.controller');
const { auth } = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const multer = require('multer');
const path = require('path');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'temp/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  // Accept images, documents, and audio files
  const filetypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt|mp3|wav|ogg/;
  const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = filetypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    cb(new Error('Only image, document and audio files are allowed'));
  }
};

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter
});

// All routes require authentication
router.use(auth);

// Basic message operations
router.post('/send', upload.array('attachments', 5), messageCtrl.sendMessage);
router.get('/conversation/:userId', messageCtrl.getConversation);
router.get('/conversations', messageCtrl.getConversations);
router.patch('/read/:messageId', messageCtrl.markAsRead);
router.delete('/:messageId', messageCtrl.deleteMessage);

// Role-based messaging
router.get('/role/:role', authorizeRoles('admin'), messageCtrl.getMessagesByRole);
router.get('/support', authorizeRoles('admin', 'teacher'), messageCtrl.getSupportMessages);
router.get('/course/:courseId', authorizeRoles('teacher', 'student'), messageCtrl.getCourseMessages);
router.post('/broadcast', authorizeRoles('admin'), upload.array('attachments', 5), messageCtrl.broadcastMessage);

// AI-powered features
router.post('/smart-reply/:messageId', messageCtrl.generateSmartReply);
router.post('/ai-assist', upload.array('attachments', 5), messageCtrl.sendMessage);
router.get('/ai-modes', (req, res) => {
  res.json({
    success: true,
    data: {
      modes: {
        TUTOR: 'tutor',
        WRITING_ASSISTANT: 'writing_assistant',
        CODE_HELPER: 'code_helper',
        STUDY_BUDDY: 'study_buddy'
      },
      messageTypes: {
        DIRECT: 'direct',
        COURSE_RELATED: 'course_related',
        ADMIN_ANNOUNCEMENT: 'admin_announcement',
        SUPPORT: 'support'
      }
    }
  });
});

// Voice message
router.post('/voice', upload.single('audio'), messageCtrl.uploadVoice);

// Message search
router.get('/search', messageCtrl.searchMessages);

module.exports = router;