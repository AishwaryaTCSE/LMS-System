const Message = require('../models/message.model');
const User = require('../models/user.model');
const openaiService = require('../services/openai.service');
const notificationService = require('../services/notification.service');
const storageService = require('../services/storage.service');
const { ROLES } = require('../config/constants');

const MESSAGE_TYPES = {
  TEXT: 'text',
  AI_SUGGESTION: 'ai_suggestion',
  AI_RESPONSE: 'ai_response',
  SMART_REPLY: 'smart_reply',
  FILE: 'file'
};

const AI_MODES = {
  TUTOR: 'tutor',
  WRITING_ASSISTANT: 'writing_assistant',
  CODE_HELPER: 'code_helper',
  STUDY_BUDDY: 'study_buddy'
};

// AI context prompts for different modes
const AI_PROMPTS = {
  [AI_MODES.TUTOR]: `You are an expert tutor. Help explain concepts clearly and provide examples.
                     When appropriate, break down complex topics into simpler steps.
                     Focus on understanding rather than just giving answers.`,
  
  [AI_MODES.WRITING_ASSISTANT]: `You are a writing assistant. Help improve writing clarity,
                                suggest better phrasing, and correct grammar/style issues.
                                Explain your suggestions to help users learn.`,
  
  [AI_MODES.CODE_HELPER]: `You are a coding assistant. Help debug code, suggest improvements,
                          and explain programming concepts. Provide code examples when helpful.
                          Focus on best practices and clear explanations.`,
  
  [AI_MODES.STUDY_BUDDY]: `You are a study partner. Help with learning strategies,
                          ask questions to check understanding, and provide encouragement.
                          Make learning engaging and interactive.`
};

/**
 * Send a new message with AI capabilities
 */
exports.sendMessage = async (req, res, next) => {
  try {
    const { to, content, type = MESSAGE_TYPES.TEXT, aiMode, threadId, messageType = 'direct', context = {} } = req.body;
    const from = req.user._id;
    const fromRole = req.user.role;
    
    if (!to || (!content && req.files?.length === 0)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Recipient and content/attachment required' 
      });
    }

    // Use a canonical threadId so conversation rooms are deterministic
    const canonicalThreadId = threadId || [String(from), String(to)].sort().join('_');

    // Get recipient's role
    const recipient = await User.findById(to).select('role');
    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: 'Recipient not found'
      });
    }

    // Check if the user has permission to send this type of message
    if (messageType === 'admin_announcement' && fromRole !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can send announcement messages'
      });
    }

    // For course-related messages, ensure the sender has the right permissions
    if (messageType === 'course_related' && context.courseId) {
      // Add course validation logic here if needed
    }

    const messageData = {
      from,
      fromRole,
      to,
      toRole: recipient.role,
      type,
      messageType,
      content,
      threadId: canonicalThreadId,
      attachments: [],
      aiMode,
      context
    };
    
    // Handle file attachments
    if (req.files && req.files.length > 0) {
      const uploadPromises = req.files.map(file => storageService.uploadFile(file, { folder: 'messages' }));
      const uploads = await Promise.all(uploadPromises);
      messageData.attachments = uploads.map(u => ({
        filename: u.filename,
        url: u.url,
        size: u.size,
        mimeType: req.files.find(f => f.originalname === u.filename)?.mimetype
      }));
    }
    
    const message = await Message.create(messageData);
    await message.populate('from to', 'firstName lastName avatar role');
    
    // Send real-time notification
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${to}`).emit('message:received', message);
      io.to(`conversation_${messageData.threadId}`).emit('new_message', message);
    }

    // Generate AI response if mode is specified
    if (aiMode && openaiService.OPENAI_ENABLED) {
      // Emit an "AI is typing" event so clients can show a typing indicator
      if (io) {
        io.to(`user_${from}`).emit('ai_typing', { threadId: messageData.threadId, aiMode });
        io.to(`conversation_${messageData.threadId}`).emit('ai_typing', { threadId: messageData.threadId, aiMode });
      }

      // Get conversation history for context (use canonical threadId)
      const history = await Message.find({ threadId: messageData.threadId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select('content type aiMode')
        .lean();

      const aiResponse = await openaiService.generateText({
        messages: [
          { role: 'system', content: AI_PROMPTS[aiMode] },
          ...history.reverse().map(msg => ({
            role: msg.type === MESSAGE_TYPES.AI_RESPONSE ? 'assistant' : 'user',
            content: msg.content
          })),
          { role: 'user', content }
        ],
        temperature: 0.7,
        max_tokens: 500
      });

      if (aiResponse) {
        const aiMessage = await Message.create({
          from: 'AI_ASSISTANT',
          to: from,
          type: MESSAGE_TYPES.AI_RESPONSE,
          content: aiResponse,
          threadId: messageData.threadId,
          aiMode
        });

        if (io) {
          io.to(`user_${from}`).emit('message:received', aiMessage);
          io.to(`conversation_${messageData.threadId}`).emit('new_message', aiMessage);
          // Notify clients that AI finished typing
          io.to(`user_${from}`).emit('ai_typing_stop', { threadId: messageData.threadId });
          io.to(`conversation_${messageData.threadId}`).emit('ai_typing_stop', { threadId: messageData.threadId });
        }
      }
    }
    
    // Create notification
    const sender = await User.findById(from);
    await notificationService.notifyMessageReceived(to, sender.fullName, io);
    
    res.status(201).json({ success: true, data: message });
  } catch (error) {
    console.error('Send message error:', error);
    next(error);
  }
};

/**
 * Get conversation between two users with role-based access control
 */
exports.getConversation = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 20 } = req.query; // Added pagination parameters
    const currentUser = req.user._id;
    const currentUserRole = req.user.role;
    
    // For admins, allow viewing any conversation
    const isAdmin = currentUserRole === 'admin';
    
    const query = {
      $or: [
        { from: currentUser, to: userId },
        { from: userId, to: currentUser }
      ]
    };

    // For non-admins, ensure they're part of the conversation
    if (!isAdmin) {
      const isParticipant = await Message.findOne(query);
      
      if (!isParticipant) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to view this conversation'
        });
      }
    }
    
    const options = {
      sort: { createdAt: -1 }, // Get latest messages first for reverse order display
      limit: Number(limit),
      skip: (Number(page) - 1) * Number(limit)
    };

    const total = await Message.countDocuments(query);

    const messages = await Message.find(query, null, options)
      .populate('from to', 'firstName lastName avatar role')
      .lean();
    
    // Mark messages as read if they're being viewed by the recipient
    await Message.updateMany(
      { to: currentUser, from: userId, read: false },
      { $set: { read: true, readAt: new Date() } }
    );
      
    // Reverse messages for chronological order on the client (oldest first)
    res.json({
      success: true,
      data: messages.reverse(),
      pagination: { page: Number(page), limit: Number(limit), total, totalPages: Math.ceil(total / Number(limit)) }
    });
  } catch (error) {
    console.error('Get conversation error:', error);
    next(error);
  }
};

/**
 * Get user's conversations list
 */
exports.getConversations = async (req, res, next) => {
  try {
    const userId = req.user._id;
    
    // Get unique conversation partners
    const messages = await Message.aggregate([
      {
        $match: {
          $or: [{ from: userId }, { to: userId }]
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$from', userId] },
              '$to',
              '$from'
            ]
          },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$to', userId] }, { $eq: ['$read', false] }] },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'partner'
        }
      },
      {
        $unwind: '$partner'
      },
      {
        $project: {
          partnerId: '$_id',
          partnerName: { $concat: ['$partner.firstName', ' ', '$partner.lastName'] },
          partnerAvatar: '$partner.avatar',
          lastMessage: '$lastMessage.content',
          lastMessageTime: '$lastMessage.createdAt',
          unreadCount: 1
        }
      },
      {
        $sort: { lastMessageTime: -1 }
      }
    ]);
    
    res.json({ success: true, data: messages });
  } catch (error) {
    console.error('Get conversations error:', error);
    next(error);
  }
};

/**
 * Mark messages as read
 */
exports.markAsRead = async (req, res, next) => {
  try {
    const { messageIds } = req.body;
    const userId = req.user._id;
    
    await Message.updateMany(
      { _id: { $in: messageIds }, to: userId },
      { read: true, readAt: new Date() }
    );
    
    res.json({ success: true, message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    next(error);
  }
};

/**
 * Generate smart reply
 */
exports.generateSmartReply = async (req, res, next) => {
  try {
    const { messageId } = req.params;
    
    const message = await Message.findById(messageId)
      .populate('from', 'firstName lastName role')
      .populate('to', 'firstName lastName role');

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    if (!openaiService.OPENAI_ENABLED) {
      return res.status(503).json({
        success: false,
        message: 'AI services are not available'
      });
    }

    const suggestions = await openaiService.generateText({
      messages: [
        {
          role: 'system',
          content: 'Generate 3 concise, context-appropriate smart reply suggestions for the following message. ' +
                   'Each reply should be different in tone (professional, friendly, and neutral). ' +
                   'Keep replies under 100 characters each.'
        },
        {
          role: 'user',
          content: message.content
        }
      ],
      temperature: 0.7,
      max_tokens: 200
    });

    // Parse the suggestions into an array
    const replies = suggestions.split('\n')
      .filter(s => s.trim())
      .map(s => s.replace(/^[0-9]+\.\s*/, '').trim())
      .filter(s => s.length > 0 && s.length <= 100);

    res.json({
      success: true,
      data: replies
    });

  } catch (error) {
    next(error);
  }
};

/**
 * Get messages by role (admin only)
 */
exports.getMessagesByRole = async (req, res, next) => {
  try {
    const { role } = req.params;
    const { page = 1, limit = 20 } = req.query;

    // Only admin can access this endpoint
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only administrators can access this endpoint'
      });
    }

    // Validate role
    if (!Object.values(ROLES).includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role specified'
      });
    }

    const options = {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      sort: { createdAt: -1 },
      populate: [
        { path: 'from', select: 'firstName lastName avatar role' },
        { path: 'to', select: 'firstName lastName avatar role' }
      ]
    };

    // Find messages where either sender or receiver has the specified role
    const query = {
      $or: [
        { fromRole: role },
        { toRole: role }
      ]
    };

    // Assuming Message.paginate is available (e.g., from mongoose-paginate-v2)
    const messages = await Message.paginate(query, options);

    res.json({
      success: true,
      data: messages.docs,
      pagination: {
        total: messages.totalDocs,
        limit: messages.limit,
        page: messages.page,
        pages: messages.totalPages
      }
    });
  } catch (error) {
    console.error('Get messages by role error:', error);
    next(error);
  }
};

/**
 * Delete message
 */
exports.deleteMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user._id; // Corrected: Removed duplicate declaration
    
    const message = await Message.findOne({ _id: id, from: userId });
    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found' });
    }
    
    // Delete attachments if any
    if (message.attachments && message.attachments.length > 0) {
      const deletePromises = message.attachments.map(att => storageService.deleteFile(att.url));
      await Promise.all(deletePromises);
    }
    
    await Message.findByIdAndDelete(id);
    
    res.json({ success: true, message: 'Message deleted' });
  } catch (error) {
    console.error('Delete message error:', error);
    next(error);
  }
};

/**
 * Get AI suggestion for reply (OpenAI)
 */
exports.getSuggestion = async (req, res, next) => {
  try {
    const { conversation } = req.body;
    
    if (!conversation || conversation.length === 0) {
      return res.status(400).json({ success: false, message: 'Conversation history required' });
    }
    
    const result = await openaiService.getAssistantSuggestion(conversation);
    
    res.json({ success: result.success, data: result });
  } catch (error) {
    console.error('Get suggestion error:', error);
    next(error);
  }
};

/**
 * Upload voice message
 */
exports.uploadVoice = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Audio file required' });
    }
    
    const result = await storageService.uploadFile(req.file, { folder: 'voice-messages', resourceType: 'audio' });
    
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Upload voice error:', error);
    next(error);
  }
};

// Backwards-compatible handlers expected by student routes
exports.getMyMessages = async (req, res, next) => {
      try {
        // Reuse getConversations logic to return conversation list for the user
        const userId = req.user._id;
        const messages = await Message.aggregate([
          { $match: { $or: [{ from: userId }, { to: userId }] } },
          { $sort: { createdAt: -1 } },
          { $group: {
            _id: { $cond: [ { $eq: ['$from', userId] }, '$to', '$from' ] },
            lastMessage: { $first: '$$ROOT' },
            unreadCount: { $sum: { $cond: [ { $and: [ { $eq: ['$to', userId] }, { $eq: ['$read', false] } ] }, 1, 0 ] } }
          } },
          { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'partner' } },
          { $unwind: '$partner' },
          { $project: {
            partnerId: '$_id',
            partnerName: { $concat: ['$partner.firstName', ' ', '$partner.lastName'] },
            partnerAvatar: '$partner.avatar',
            lastMessage: '$lastMessage.content',
            lastMessageTime: '$lastMessage.createdAt',
            unreadCount: 1
          } },
          { $sort: { lastMessageTime: -1 } }
        ]);

        res.json({ success: true, data: messages });
      } catch (err) {
        next(err);
      }
      };

/**
 * Get support messages (for admin and teacher roles)
 */
exports.getSupportMessages = async (req, res, next) => {
      try {
        const { page = 1, limit = 20 } = req.query;
        const userId = req.user._id;
        const userRole = req.user.role;

        const options = {
          page: parseInt(page, 10),
          limit: parseInt(limit, 10),
          sort: { createdAt: -1 },
          populate: [
            { path: 'from', select: 'firstName lastName avatar role' },
            { path: 'to', select: 'firstName lastName avatar role' }
          ]
        };

        // For admins, show all support messages
        // For teachers, only show messages they've sent or received
        const query = { messageType: 'support' };
        if (userRole === 'teacher') {
          query.$or = [
            { from: userId },
            { to: userId }
          ];
        }

        const messages = await Message.paginate(query, options);
        
        res.json({
          success: true,
          data: messages.docs,
          pagination: {
            total: messages.totalDocs,
            limit: messages.limit,
            page: messages.page,
            pages: messages.totalPages
          }
        });
      } catch (error) {
        console.error('Get support messages error:', error);
        next(error);
      }
      };

/**
 * Get course-related messages
 */
exports.getCourseMessages = async (req, res, next) => {
      try {
        const { courseId } = req.params;
        const { page = 1, limit = 20 } = req.query;
        const userId = req.user._id;
        const userRole = req.user.role;

        // Verify user has access to this course
        // Add your course access verification logic here
        // For example: await verifyCourseAccess(userId, courseId, userRole);

        const options = {
          page: parseInt(page, 10),
          limit: parseInt(limit, 10),
          sort: { createdAt: -1 },
          populate: [
            { path: 'from', select: 'firstName lastName avatar role' },
            { path: 'to', select: 'firstName lastName avatar role' }
          ]
        };

        const query = {
          messageType: 'course_related',
          'context.courseId': courseId
        };

        // For students, only show messages they've sent or received
        if (userRole === 'student') {
          query.$or = [
            { from: userId },
            { to: userId }
          ];
        }

        const messages = await Message.paginate(query, options);
        
        res.json({
          success: true,
          data: messages.docs,
          pagination: {
            total: messages.totalDocs,
            limit: messages.limit,
            page: messages.page,
            pages: messages.totalPages
          }
        });
      } catch (error) {
        console.error('Get course messages error:', error);
        next(error);
      }
      };

exports.broadcastMessage = async (req, res, next) => {
  try {
    const { content, messageType = 'admin_announcement', context = {} } = req.body;
    const from = req.user._id;
    
    if (!content) {
      return res.status(400).json({ 
        success: false, 
        message: 'Message content is required' 
      });
    }

    // Get all active users to broadcast to
    const users = await User.find({ isActive: true }).select('_id');
    const userIds = users.map(user => user._id);

    // Create messages for each recipient
    const messages = userIds.map(to => ({
      from,
      to,
      content,
      messageType,
      context,
      isBroadcast: true
    }));

    const createdMessages = await Message.insertMany(messages);
    
    // Emit socket event for real-time updates
    const io = req.app.get('io');
    if (io) {
      io.emit('broadcast:new', { 
        from: req.user,
        content,
        messageType,
        context,
        sentAt: new Date()
      });
    }

    res.status(201).json({ 
      success: true, 
      message: 'Broadcast message sent successfully',
      data: createdMessages 
    });
  } catch (error) {
    console.error('Broadcast message error:', error);
    next(error);
  }
};

exports.getMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const msg = await Message.findById(id).populate('from to', 'firstName lastName avatar');
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
    
    const userId = req.user._id.toString();
    if (msg.from._id.toString() !== userId && msg.to._id.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    
    res.json({ success: true, data: msg });
  } catch (err) {
    next(err);
  }
};

/**
 * Search messages
 */
exports.searchMessages = async (req, res, next) => {
  try {
    const { query, page = 1, limit = 20 } = req.query;
    const userId = req.user._id;
    
    if (!query || query.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const options = {
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      sort: { createdAt: -1 },
      populate: [
        { path: 'from', select: 'firstName lastName avatar role' },
        { path: 'to', select: 'firstName lastName avatar role' }
      ]
    };

    const searchQuery = {
      $and: [
        {
          $or: [
            { from: userId },
            { to: userId }
          ]
        },
        {
          $or: [
            { content: { $regex: query, $options: 'i' } },
            { 'attachments.filename': { $regex: query, $options: 'i' } }
          ]
        }
      ]
    };

    const messages = await Message.paginate(searchQuery, options);
    
    res.json({
      success: true,
      data: messages.docs,
      pagination: {
        total: messages.totalDocs,
        limit: messages.limit,
        page: messages.page,
        pages: messages.totalPages
      }
    });
  } catch (error) {
    console.error('Search messages error:', error);
    next(error);
  }
};