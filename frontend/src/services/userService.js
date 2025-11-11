// Adapter that forwards legacy user service calls to backend API-based implementations
import * as userApi from './userService.api';
import { message } from 'antd';

export const createUser = async (userData) => {
  try {
    const id = await userApi.createUser(userData);
    message.success('User created successfully');
    return id;
  } catch (err) {
    console.error('createUser error:', err);
    message.error(err.response?.data?.message || 'Failed to create user');
    throw err;
  }
};

export const updateUser = async (userId, updates) => {
  try {
    return await userApi.updateUser(userId, updates);
  } catch (err) {
    console.error('updateUser error:', err);
    message.error(err.response?.data?.message || 'Failed to update user');
    throw err;
  }
};

export const deleteUser = async (userId) => {
  try {
    return await userApi.deleteUser(userId);
  } catch (err) {
    console.error('deleteUser error:', err);
    message.error(err.response?.data?.message || 'Failed to delete user');
    throw err;
  }
};

export const subscribeToUsers = (callback, role = null) => {
  // Use polling-based compatibility helper from API file
  if (userApi.startUsersPolling) {
    return userApi.startUsersPolling(callback, { role });
  }
  // Fallback: fetch once
  (async () => {
    try {
      const users = await userApi.getUsers({ role });
      callback(users);
    } catch (err) {
      console.error('subscribeToUsers fallback error:', err);
    }
  })();
  return () => {};
};

export const searchUsers = async (searchTerm, role = null) => {
  return userApi.searchUsers(searchTerm, role);
};

export const exportUsersToCSV = async (role = null) => {
  return userApi.exportUsersToCSV(role);
};

// Re-export getUsers for internal usage
export const getUsers = userApi.getUsers;