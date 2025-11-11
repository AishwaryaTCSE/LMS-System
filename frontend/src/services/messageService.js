// Re-implemented to use backend REST/socket APIs instead of Firebase
import { io } from 'socket.io-client';
import * as messagesApi from '../api/messagesApi';
import { toast } from 'react-toastify';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api/v1', '') || 'http://localhost:5000';
let socket = null;

export const sendMessage = async (senderId, receiverId, message, type = 'text') => {
  try {
    const payload = {
      to: receiverId,
      content: typeof message === 'string' ? message : JSON.stringify(message),
      type,
      meta: { senderId }
    };
    const res = await messagesApi.sendMessage(payload);
    return res?.data?.id || res?.id || null;
  } catch (error) {
    console.error('Error sending message via API:', error);
    toast.error('Failed to send message');
    throw error;
  }
};

export const subscribeToMessages = (userId, callback) => {
  // Initialize socket if necessary
  if (!socket) {
    socket = io(SOCKET_URL, { transports: ['websocket'], auth: { token: localStorage.getItem('token') } });
  }

  const handler = (msg) => {
    // Only forward messages intended for this user
    const recipient = msg.to || msg.receiverId || msg.recipientId;
    if (!recipient || recipient === userId || msg.threadId?.includes(userId)) {
      callback(msg);
    }
  };

  socket.on('message:received', handler);

  // Return unsubscribe function
  return () => {
    if (socket) {
      socket.off('message:received', handler);
    }
  };
};

export const markMessageAsRead = async (messageId) => {
  try {
    await messagesApi.markAsRead([messageId]);
  } catch (error) {
    console.error('Error marking message as read via API:', error);
  }
};

export const uploadFileToStorage = async (file, path) => {
  // Use messagesApi sendMessageWithFile/uploadVoiceMessage depending on context
  const formData = new FormData();
  formData.append('file', file);
  try {
    const res = await messagesApi.sendMessageWithFile(formData);
    return res;
  } catch (error) {
    console.error('Error uploading file via API:', error);
    throw error;
  }
};

export const sendVoiceMessage = async (receiverId, audioBlob) => {
  try {
    const res = await messagesApi.uploadVoiceMessage(audioBlob);
    // If API returns message id or data, return it
    return res;
  } catch (error) {
    console.error('Error sending voice message via API:', error);
    toast.error('Failed to send voice message');
    throw error;
  }
};

export const sendAttachment = async (receiverId, files) => {
  try {
    const formData = new FormData();
    formData.append('to', receiverId);
    Array.from(files).forEach((file) => formData.append('attachments', file));
    const res = await messagesApi.sendMessageWithFile(formData);
    return res;
  } catch (error) {
    console.error('Error sending attachments via API:', error);
    toast.error('Failed to send files');
    throw error;
  }
};

export const deleteMessage = async (messageId) => {
  try {
    // Backend supports DELETE /messages/:id via messagesApi
    const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'}/messages/${messageId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    if (!res.ok) throw new Error('Failed to delete message');
    toast.success('Message deleted successfully');
    return true;
  } catch (error) {
    console.error('Error deleting message via API:', error);
    toast.error('Failed to delete message');
    throw error;
  }
};

export const getUnreadCount = async (userId) => {
  try {
    const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1'}/messages/unread-count?userId=${userId}`, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    if (!res.ok) return 0;
    const data = await res.json();
    return data?.count || 0;
  } catch (error) {
    console.error('Error getting unread count via API:', error);
    return 0;
  }
};