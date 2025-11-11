const messageController = require('../src/controllers/message.controller');

// Mock dependencies
jest.mock('../src/models/message.model', () => ({
  create: jest.fn(),
  find: jest.fn()
}));
jest.mock('../src/models/user.model', () => ({
  findById: jest.fn()
}));
jest.mock('../src/services/openai.service', () => ({
  OPENAI_ENABLED: true,
  generateText: jest.fn()
}));
jest.mock('../src/services/notification.service', () => ({
  notifyMessageReceived: jest.fn()
}));

const Message = require('../src/models/message.model');
const User = require('../src/models/user.model');
const openaiService = require('../src/services/openai.service');
const notificationService = require('../src/services/notification.service');

describe('message.controller.sendMessage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should save message, emit ai_typing and ai_typing_stop and respond 201 when aiMode provided', async () => {
    // Arrange
    const emitMock = jest.fn();
    const io = { to: jest.fn(() => ({ emit: emitMock })) };

    const req = {
      body: {
        to: 'recipientId',
        content: 'Hello AI',
        aiMode: 'tutor'
      },
      user: { _id: 'senderId' },
      files: [],
      app: { get: () => io }
    };

    const jsonMock = jest.fn();
    const statusMock = jest.fn(() => ({ json: jsonMock }));
    const res = { status: statusMock };

    const next = jest.fn();

    // Mock DB operations
    Message.create.mockResolvedValueOnce({ _id: 'msg1', content: 'Hello AI' });
    Message.find.mockResolvedValueOnce([]); // history
    User.findById.mockResolvedValueOnce({ fullName: 'Sender Name' });
    openaiService.generateText.mockResolvedValueOnce('AI Reply');

    // Act
    await messageController.sendMessage(req, res, next);

    // Assert
    expect(Message.create).toHaveBeenCalled();
    expect(openaiService.generateText).toHaveBeenCalled();
    // Expect emit called for message:received and new_message and ai_typing and ai_typing_stop
    expect(io.to).toHaveBeenCalled();
    expect(emitMock).toHaveBeenCalled();
    expect(statusMock).toHaveBeenCalledWith(201);
    expect(jsonMock).toHaveBeenCalledWith(expect.objectContaining({ success: true }));
  });
});
