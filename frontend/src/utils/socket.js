import { io } from 'socket.io-client';

const SOCKET_URL = (typeof window !== 'undefined' && window.location)
  ? `${window.location.protocol}//${window.location.hostname}:5000`
  : 'http://localhost:5000';

let socket = null;

export const initSocket = (userId) => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      console.debug('Socket connected', socket.id);
    });

    socket.on('disconnect', (reason) => {
      console.debug('Socket disconnected', reason);
    });
  }

  if (userId && socket) {
    try {
      socket.emit('join', userId);
    } catch (err) {
      console.warn('Failed to emit join event', err);
    }
  }

  return socket;
};

export const joinConversationRoom = (conversationId) => {
  if (!socket || !conversationId) return;
  socket.emit('join_conversation', conversationId);
};

export const disconnectSocket = () => {
  if (!socket) return;
  socket.disconnect();
  socket = null;
};

export const getSocket = () => socket;

export default {
  initSocket,
  joinConversationRoom,
  disconnectSocket,
  getSocket
};
