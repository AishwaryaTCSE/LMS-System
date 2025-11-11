// Adapter to use backend analytics API instead of Firestore
import * as analyticsApi from './analyticsService.api';

export const trackUserLogin = analyticsApi.trackUserLogin;
export const trackMessageSent = analyticsApi.trackMessageSent;
export const trackCourseView = analyticsApi.trackCourseView;
export const subscribeToDashboardStats = analyticsApi.subscribeToDashboardStats;
export const subscribeToUserAnalytics = analyticsApi.subscribeToUserAnalytics;
export const getDailyStats = analyticsApi.getDailyStats;