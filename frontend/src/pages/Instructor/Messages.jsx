// src/pages/Instructor/Messages.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { 
  FiSearch, 
  FiMessageSquare, 
  FiUser, 
  FiPaperclip, 
  FiMic, 
  FiSmile,
  FiSend,
  FiChevronLeft,
  FiMoreVertical,
  FiCheck,
  FiClock,
  FiChevronDown
} from 'react-icons/fi';
import { getConversations, getConversation, sendMessage as apiSendMessage } from '../../api/messagesApi';
import useAuth from '../../hooks/useAuth';
import { initSocket, joinConversationRoom, getSocket } from '../../utils/socket';

const InstructorMessages = () => {
  const [activeChat, setActiveChat] = useState(null);
  const [message, setMessage] = useState('');
  const [aiMode, setAiMode] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showMobileChat, setShowMobileChat] = useState(false);

  
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [aiTyping, setAiTyping] = useState(false);

  const filteredConversations = conversations.filter(conv => 
    conv.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const startNewChat = () => {
    // Implementation for starting a new chat
    console.log('Starting new chat...');
  };

  const sendMessage = () => {
    if (message.trim() === '' || !activeChat) return;
    const payload = {
      to: activeChat.id,
      type: 'text',
      content: message.trim(),
      aiMode: aiMode || undefined
    };

    // optimistic update
  const temp = { id: Date.now(), sender: 'instructor', text: message.trim(), time: new Date().toLocaleTimeString(), read: false };
    setMessages((m) => [...m, temp]);
    setMessage('');

    apiSendMessage(payload).then(() => {
      // Ideally update message with real id from server
      // For now we assume success; you can merge server response later
    }).catch((err) => {
      console.error('Send message error', err);
      // revert optimistic update on failure (simple approach)
      setMessages((m) => m.filter(msg => msg.id !== temp.id));
      alert(err.message || 'Failed to send message');
    });
  };

  const { user } = useAuth();

  // Initialize socket on mount when user is known
  useEffect(() => {
    if (!user) return;
    initSocket(user._id);

    return () => {
      // remove listeners (we don't disconnect globally to allow other parts of app to reuse socket)
      const s = getSocket();
      if (s) {
        s.off('new_message');
        s.off('message:received');
        s.off('notification');
      }
    };
  }, [user]);

  // Handler when server pushes a new message
  const handleNewMessage = useCallback((msg) => {
    try {
      // msg may be the full message object
      if (!msg) return;
      // If activeChat is set, decide whether to append
      const partnerId = activeChat?.id;
      const myId = user?._id;
      const possibleThread1 = `${myId}_${partnerId}`;
      const possibleThread2 = `${partnerId}_${myId}`;
      // If AI responded, clear typing indicator
      if (msg.from === 'AI_ASSISTANT') {
        setAiTyping(false);
      }

      if (msg.threadId && (msg.threadId === possibleThread1 || msg.threadId === possibleThread2)) {
        setMessages(prev => [...prev, msg]);
      } else if (msg.from === partnerId || msg.to === partnerId) {
        setMessages(prev => [...prev, msg]);
      }
    } catch (err) {
      console.error('Error handling new_message', err);
    }
  }, [activeChat, user]);

  const handleAiTyping = useCallback((payload) => {
    try {
      if (!payload) return;
      const partnerId = activeChat?.id;
      const myId = user?._id;
      const canonical = [String(myId), String(partnerId)].sort().join('_');
      if (payload.threadId === canonical) {
        setAiTyping(true);
      }
    } catch (err) {
      console.error('Error handling ai_typing', err);
    }
  }, [activeChat, user]);

  const handleAiTypingStop = useCallback((payload) => {
    try {
      if (!payload) return;
      const partnerId = activeChat?.id;
      const myId = user?._id;
      const canonical = [String(myId), String(partnerId)].sort().join('_');
      if (payload.threadId === canonical) {
        setAiTyping(false);
      }
    } catch (err) {
      console.error('Error handling ai_typing_stop', err);
    }
  }, [activeChat, user]);

  const handleMessageReceived = useCallback((msg) => {
    // simple handler - append if relevant
    handleNewMessage(msg);
  }, [handleNewMessage]);

  const handleNotification = useCallback((note) => {
    console.debug('Notification received', note);
  }, []);

  // Auto-select first conversation on larger screens
  useEffect(() => {
    const loadConversations = async () => {
      try {
        setLoadingConversations(true);
        const res = await getConversations();
        const items = res.data || res;
        setConversations(items || []);
        if (window.innerWidth >= 768 && items && items.length > 0 && !activeChat) {
          setActiveChat(items[0]);
        }
      } catch (err) {
        console.error('Failed to load conversations', err);
      } finally {
        setLoadingConversations(false);
      }
    };

    loadConversations();
  }, [conversations, activeChat]);

  // Load messages when activeChat changes
  useEffect(() => {
    if (!activeChat) return;
    const loadMessages = async () => {
      try {
        setLoadingMessages(true);
        const res = await getConversation(activeChat.id);
        const items = res.data || res;
        setMessages(items || []);
      } catch (err) {
        console.error('Failed to load conversation', err);
        setMessages([]);
      } finally {
        setLoadingMessages(false);
      }
    };

    loadMessages();
    // join socket rooms for this conversation (both possible threadId orders)
    if (user && activeChat) {
      const canonical = [String(user._id), String(activeChat.id)].sort().join('_');
      joinConversationRoom(canonical);

      const s = getSocket();
      if (s) {
        s.on('new_message', handleNewMessage);
        s.on('message:received', handleMessageReceived);
        s.on('notification', handleNotification);
        s.on('ai_typing', handleAiTyping);
        s.on('ai_typing_stop', handleAiTypingStop);
      }
    }

    return () => {
      const s = getSocket();
      if (s) {
        s.off('new_message', handleNewMessage);
        s.off('message:received', handleMessageReceived);
        s.off('notification', handleNotification);
        s.off('ai_typing', handleAiTyping);
        s.off('ai_typing_stop', handleAiTypingStop);
      }
    };
  }, [activeChat, user, handleNewMessage, handleMessageReceived, handleNotification, handleAiTyping, handleAiTypingStop]);

  return (
    <div className="flex h-[calc(100vh-64px)] bg-gray-50">
      {/* Sidebar - Conversation List */}
      <div className={`${showMobileChat ? 'hidden' : 'flex'} md:flex flex-col w-full md:w-80 lg:w-96 border-r border-gray-200 bg-white`}>
  <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Messages</h2>
            <button 
              onClick={startNewChat}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full"
            >
              <FiMessageSquare className="h-5 w-5" />
            </button>
          </div>
          
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <FiSearch className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md text-sm placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              placeholder="Search messages"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loadingConversations ? (
            <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
          ) : (
            filteredConversations.map((conversation) => {
              return (
                <div 
                  key={conversation.id}
                  className={`flex items-center p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 ${activeChat?.id === conversation.id ? 'bg-blue-50' : ''}`}
                  onClick={() => {
                    setActiveChat(conversation);
                    setShowMobileChat(true);
                  }}
                >
                  <div className="relative">
                    <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-medium">
                      {conversation.avatar}
                    </div>
                    {conversation.online && (
                      <div className="absolute bottom-0 right-0 h-3 w-3 bg-green-500 rounded-full border-2 border-white"></div>
                    )}
                  </div>
                  <div className="ml-3 flex-1 min-w-0">
                    <div className="flex justify-between items-center">
                      <h3 className="text-sm font-medium text-gray-900 truncate">{conversation.name}</h3>
                      <span className="text-xs text-gray-500">{conversation.time}</span>
                    </div>
                    <p className="text-sm text-gray-500 truncate">{conversation.lastMessage}</p>
                  </div>
                  {conversation.unread > 0 && (
                    <div className="ml-2 bg-indigo-600 text-white text-xs font-medium rounded-full h-5 w-5 flex items-center justify-center">
                      {conversation.unread}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={`${!showMobileChat && 'hidden'} md:flex flex-col flex-1 bg-white`}>
        {activeChat ? (
          <>
            {/* Chat Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center">
                <button 
                  className="md:hidden mr-2 p-1 rounded-full hover:bg-gray-100"
                  onClick={() => setShowMobileChat(false)}
                >
                  <FiChevronLeft className="h-5 w-5 text-gray-500" />
                </button>
                <div className="flex items-center">
                  <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-medium">
                    {activeChat.avatar}
                  </div>
                  <div className="ml-3">
                    <h3 className="text-base font-medium text-gray-900">{activeChat.name}</h3>
                    <p className="text-xs text-gray-500">
                      {activeChat.online ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full">
                  <FiMoreVertical className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 p-4 overflow-y-auto bg-gray-50">
              <div className="space-y-4">
                {loadingMessages ? (
                  <div className="text-center text-sm text-gray-500">Loading messages...</div>
                ) : (
                  messages.map((msg) => {
                    return (
                      <div 
                        key={msg.id} 
                        className={`flex ${msg.sender === 'instructor' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div 
                          className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-lg ${
                            msg.sender === 'instructor' 
                              ? 'bg-indigo-600 text-white rounded-tr-none' 
                              : 'bg-white border border-gray-200 rounded-tl-none'
                          }`}
                        >
                          <p className="text-sm">{msg.text}</p>
                          <div className={`flex items-center justify-end mt-1 space-x-1 text-xs ${
                            msg.sender === 'instructor' ? 'text-indigo-100' : 'text-gray-400'
                          }`}>
                            <span>{msg.time}</span>
                            {msg.sender === 'instructor' && (
                              <span>
                                {msg.read ? (
                                  <FiCheck className="h-3 w-3 text-blue-300" />
                                ) : (
                                  <FiClock className="h-3 w-3" />
                                )}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                {aiTyping && (
                  <div className="flex justify-start">
                    <div className="max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-lg bg-white border border-gray-200 rounded-tl-none">
                      <p className="text-sm text-gray-600">AI is typing<span className="animate-pulse">...</span></p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-200 bg-white">
              <div className="flex items-center">
                <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full">
                  <FiPaperclip className="h-5 w-5" />
                </button>
                <div className="flex-1 mx-2">
                  <input
                    type="text"
                    className="w-full px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                    placeholder="Type a message..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                  />
                </div>
                <div className="flex items-center space-x-1">
                  {/* AI mode selector */}
                  <div className="mr-2 flex items-center space-x-2">
                    <select
                      value={aiMode}
                      onChange={(e) => setAiMode(e.target.value)}
                      className="text-xs py-1 px-2 border border-gray-200 rounded-md"
                    >
                      <option value="">No AI</option>
                      <option value="tutor">AI: Tutor</option>
                      <option value="writing_assistant">AI: Writing Assistant</option>
                      <option value="code_helper">AI: Code Helper</option>
                      <option value="study_buddy">AI: Study Buddy</option>
                    </select>
                  </div>
                  <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full">
                    <FiSmile className="h-5 w-5" />
                  </button>
                  <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-full">
                    <FiMic className="h-5 w-5" />
                  </button>
                  <button 
                    className="p-2 text-white bg-indigo-600 hover:bg-indigo-700 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                    onClick={sendMessage}
                  >
                    <FiSend className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-indigo-100">
              <FiMessageSquare className="h-6 w-6 text-indigo-600" />
            </div>
            <h3 className="mt-2 text-sm font-medium text-gray-900">No conversation selected</h3>
            <p className="mt-1 text-sm text-gray-500">
              Select a conversation or start a new one
            </p>
            <div className="mt-6">
              <button
                type="button"
                className="inline-flex items-center px-4 py-2 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                onClick={startNewChat}
              >
                <FiMessageSquare className="-ml-1 mr-2 h-5 w-5" />
                New Message
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default InstructorMessages;