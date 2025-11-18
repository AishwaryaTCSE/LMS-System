import React, { useState, useEffect, useRef } from 'react';
import { FiSend, FiTrash2, FiMessageSquare } from 'react-icons/fi';

const AIChatbot = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  // Load messages from localStorage on component mount
  useEffect(() => {
    const savedMessages = localStorage.getItem('aiChatMessages');
    if (savedMessages) {
      setMessages(JSON.parse(savedMessages));
    } else {
      // Add welcome message if no messages exist
      const welcomeMessage = {
        id: Date.now(),
        sender: 'ai',
        text: 'Hello! I\'m your AI assistant. How can I help you today?',
        time: new Date().toLocaleTimeString(),
      };
      setMessages([welcomeMessage]);
    }
  }, []);

  // Save messages to localStorage when they change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('aiChatMessages', JSON.stringify(messages));
    }
  }, [messages]);

  // Auto-scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Generate AI response
  const generateAIResponse = async (userMessage) => {
    // Simple response mapping
    const responses = {
      'hello': 'Hello! How can I assist you today?',
      'hi': 'Hi there! How can I help you with your courses?',
      'help': 'I can help with course information, assignments, and general questions. What do you need?',
      'assignment': 'For assignment help, please check the Assignments section or contact your instructor directly.',
      'due date': 'Please check the course schedule or the assignment details for due dates.',
      'grade': 'You can check your grades in the Gradebook section.',
      'thank': 'You\'re welcome! Is there anything else I can help you with?',
      'bye': 'Goodbye! Feel free to come back if you have more questions.'
    };

    // Find a matching response
    const lowerMessage = userMessage.toLowerCase();
    let response = 'I\'m here to help! Could you please rephrase your question?';
    
    for (const [key, value] of Object.entries(responses)) {
      if (lowerMessage.includes(key)) {
        response = value;
        break;
      }
    }

    // Simulate typing delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    return response;
  };

  // Handle sending a message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    // Add user message
    const userMessage = {
      id: Date.now(),
      sender: 'user',
      text: input.trim(),
      time: new Date().toLocaleTimeString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    try {
      // Get AI response
      const aiResponse = await generateAIResponse(input.trim());
      
      // Add AI response
      const aiMessage = {
        id: Date.now() + 1,
        sender: 'ai',
        text: aiResponse,
        time: new Date().toLocaleTimeString(),
      };
      
      setMessages(prev => [...prev, aiMessage]);
    } catch (error) {
      console.error('Error generating AI response:', error);
    } finally {
      setIsTyping(false);
    }
  };

  // Clear chat history
  const clearChat = () => {
    if (window.confirm('Are you sure you want to clear the chat history?')) {
      setMessages([{
        id: Date.now(),
        sender: 'ai',
        text: 'Hello! I\'m your AI assistant. How can I help you today?',
        time: new Date().toLocaleTimeString(),
      }]);
      localStorage.removeItem('aiChatMessages');
    }
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-md overflow-hidden">
      {/* Chat header */}
      <div className="flex justify-between items-center p-4 bg-indigo-600 text-white">
        <div className="flex items-center space-x-2">
          <FiMessageSquare className="h-5 w-5" />
          <h2 className="text-lg font-semibold">AI Assistant</h2>
        </div>
        <button 
          onClick={clearChat}
          className="p-1 rounded-full hover:bg-indigo-700 transition-colors"
          title="Clear chat"
        >
          <FiTrash2 className="h-4 w-4" />
        </button>
      </div>

      {/* Messages container */}
      <div className="flex-1 p-4 overflow-y-auto bg-gray-50">
        <div className="space-y-4">
          {messages.map((message) => (
            <div 
              key={message.id}
              className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div 
                className={`max-w-xs md:max-w-md lg:max-w-lg px-4 py-2 rounded-lg ${
                  message.sender === 'user'
                    ? 'bg-indigo-600 text-white rounded-br-none'
                    : 'bg-white border border-gray-200 rounded-bl-none'
                }`}
              >
                <p className="text-sm">{message.text}</p>
                <p className="text-xs mt-1 opacity-70">
                  {message.time}
                </p>
              </div>
            </div>
          ))}
          
          {isTyping && (
            <div className="flex items-center space-x-1 p-2">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input area */}
      <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-200">
        <div className="flex items-center space-x-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="flex-1 p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            disabled={isTyping}
          />
          <button
            type="submit"
            disabled={!input.trim() || isTyping}
            className="p-2 bg-indigo-600 text-white rounded-lg disabled:opacity-50 hover:bg-indigo-700 transition-colors"
          >
            <FiSend className="h-5 w-5" />
          </button>
        </div>
      </form>
    </div>
  );
};

export default AIChatbot;