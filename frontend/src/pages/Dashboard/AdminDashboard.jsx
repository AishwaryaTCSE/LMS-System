import React, { useState, useEffect, useCallback } from 'react';
import { 
  FiUsers,
  FiUser,
  FiDollarSign,
  FiFileText,
  FiRefreshCw,
  FiServer,
  FiBarChart2,
  FiTrendingUp,
  FiActivity,
  FiClock,
  FiCpu,
  FiHardDrive,
  FiDatabase
} from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { getAdminDashboard } from '../../api/dashboardApi';
import Loader from '../../components/Loader';
import useAuth from '../../hooks/useAuth';
import { 
  Card, 
  Statistic, 
  Progress, 
  Row, 
  Col, 
  Typography, 
  List, 
  Avatar, 
  Badge, 
  Button, 
  Tooltip as AntdTooltip,
  Empty,
  Alert,
  Spin,
  notification
} from 'antd';
import { useNotifications } from '../../context/NotificationContext';
import { formatDistanceToNow } from 'date-fns';

const { Title, Text } = Typography;

const formatTimeAgo = (date) => {
  if (!date) return 'No date';
  const now = new Date();
  const diff = now - new Date(date);
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
};

const AdminDashboard = () => {
  const [dashboardData, setDashboardData] = useState({
    stats: {},
    systemStats: {},
    recentUsers: [],
    recentActivities: [],
    analytics: { userGrowth: [], courseEngagement: [] },
    lastUpdated: null
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const renderLoading = () => (
    <div className="h-64 flex items-center justify-center">
      <div className="flex flex-col items-center">
        <Spin size="large" />
        <p className="mt-4 text-gray-500">Loading data...</p>
      </div>
    </div>
  );

  const renderError = () => (
    <div className="bg-red-50 p-4 rounded-lg border border-red-200">
      <p className="text-red-600">Error: {error}</p>
      <Button 
        type="primary" 
        danger 
        className="mt-2"
        onClick={() => fetchDashboardData()}
        loading={loading}
      >
        Retry
      </Button>
    </div>
  );
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notifications } = useNotifications();
  const [notificationApi, contextHolder] = notification.useNotification();

  const fetchDashboardData = useCallback(async (forceRefresh = false) => {
    try {
      setLoading(!forceRefresh);
      setRefreshing(forceRefresh);
      
      const query = forceRefresh ? '?refresh=true' : '';
      const response = await getAdminDashboard(query);
      
      if (!response) {
        throw new Error('No response from server');
      }
      
      if (response.success) {
        setDashboardData(prev => ({
          ...prev,
          ...response.data,
          lastUpdated: new Date()
        }));
        setError('');
        
        if (forceRefresh) {
          notificationApi.success({
            message: 'Success',
            description: 'Dashboard data refreshed successfully',
          });
        }
      } else {
        throw new Error(response.message || 'Failed to load dashboard data');
      }
    } catch (err) {
      console.error('Dashboard error:', err);
      const errorMessage = err.response?.data?.message || err.message || 'Failed to load dashboard data';
      setError(errorMessage);
      
      // Only show notification if it's not an auto-refresh to avoid duplicate errors
      if (!refreshing) {
        notificationApi.error({
          message: 'Error',
          description: errorMessage,
          duration: 5, // Show for 5 seconds
        });
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial data load
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);
  
  // Auto-refresh every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      fetchDashboardData(true);
    }, 5 * 60 * 1000); // 5 minutes
    
    return () => clearInterval(interval);
  }, [fetchDashboardData]);

  const { stats, systemStats, recentUsers, recentActivities, analytics } = dashboardData;

  const renderStatCard = (card) => (
    <Card 
      className="h-full hover:shadow-md transition-shadow duration-200 cursor-pointer"
      onClick={() => card.path && navigate(card.path)}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{card.title}</p>
          <h3 className="text-2xl font-bold text-gray-900 mt-1">
            {card.value}
          </h3>
          {card.trend !== undefined && (
            <div className={`flex items-center mt-1 text-sm ${
              card.trend >= 0 ? 'text-green-600' : 'text-red-600'
            }`}>
              {card.trend >= 0 ? (
                <FiTrendingUp className="mr-1" />
              ) : (
                <FiTrendingDown className="mr-1" />
              )}
              {Math.abs(card.trend)}% {card.trend >= 0 ? 'increase' : 'decrease'} from last month
            </div>
          )}
        </div>
        <div className={`p-3 rounded-full ${card.color}`}>
          {card.icon}
        </div>
      </div>
    </Card>
  );

  const statsCards = [
    { 
      title: 'Total Students', 
      value: stats.totalStudents || 0, 
      icon: <FiUsers className="text-blue-500 text-2xl" />,
      color: 'bg-blue-50',
      textColor: 'text-blue-600',
      path: '/admin/students',
      trend: stats.studentGrowth || 0
    },
    { 
      title: 'Active Instructors', 
      value: stats.activeInstructors || 0, 
      icon: <FiUser className="text-purple-500 text-2xl" />,
      color: 'bg-purple-50',
      textColor: 'text-purple-600',
      path: '/admin/instructors',
      trend: stats.instructorGrowth || 0
    },
    { 
      title: 'Total Courses', 
      value: stats.totalCourses || 0, 
      icon: <FiFileText className="text-green-500 text-2xl" />,
      color: 'bg-green-50',
      textColor: 'text-green-600',
      path: '/admin/courses',
      trend: stats.courseGrowth || 0
    },
    { 
      title: 'Total Revenue', 
      value: `$${(stats.totalRevenue || 0).toLocaleString()}`, 
      icon: <FiDollarSign className="text-amber-500 text-2xl" />,
      color: 'bg-amber-50',
      textColor: 'text-amber-600',
      path: '/admin/analytics',
      trend: stats.revenueGrowth || 0,
      isCurrency: true
    },
    { 
      title: 'System Health', 
      value: `${stats.systemHealth || 0}%`, 
      icon: <FiActivity className={stats.systemHealth > 80 ? "text-green-500" : stats.systemHealth > 50 ? "text-yellow-500" : "text-red-500"} />,
      color: stats.systemHealth > 80 ? 'bg-green-50' : stats.systemHealth > 50 ? 'bg-yellow-50' : 'bg-red-50',
      textColor: stats.systemHealth > 80 ? 'text-green-600' : stats.systemHealth > 50 ? 'text-yellow-600' : 'text-red-600',
      path: '/admin/system',
      showTrend: false
    }
  ];

  const CalendarWidget = () => {
    const [currentDate] = useState(new Date());
    const month = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
    const firstDay = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay();
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    const today = new Date().getDate();
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(i);
    }

    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="bg-white rounded-lg shadow-sm p-6"
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Calendar</h3>
        </div>
        <p className="text-sm text-gray-600 mb-4">{month}</p>
        <div className="grid grid-cols-7 gap-1 text-xs text-gray-500 mb-2">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(day => (
            <div key={day} className="text-center py-1 font-medium">{day}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, idx) => (
            <div 
              key={idx} 
              className={`text-center py-2 text-sm transition-colors ${
                day 
                  ? 'hover:bg-gray-100 cursor-pointer rounded' 
                  : ''
              } ${
                day === today && 
                currentDate.getMonth() === currentMonth && 
                currentDate.getFullYear() === currentYear
                  ? 'bg-purple-500 text-white rounded-full font-semibold' 
                  : day 
                    ? 'text-gray-700' 
                    : 'text-gray-300'
              }`}
            >
              {day}
            </div>
          ))}
        </div>
      </motion.div>
    );
  };

  const UserGrowthChart = () => {
    const userGrowth = dashboardData?.analytics?.userGrowth || [];
    
    if (userGrowth.length === 0) {
      return (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-lg shadow-sm p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">User Growth</h3>
          <div className="h-64 flex items-center justify-center text-gray-500">
            No data available
          </div>
        </motion.div>
      );
    }
    
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-white rounded-lg shadow-sm p-6"
      >
        <h3 className="text-lg font-semibold text-gray-900 mb-4">User Growth</h3>
        <ResponsiveContainer width="100%" height={256}>
          <LineChart data={userGrowth}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="users" 
              stroke="#9333ea" 
              strokeWidth={2}
              dot={{ fill: '#9333ea', r: 4 }}
              name="Users"
            />
          </LineChart>
        </ResponsiveContainer>
      </motion.div>
    );
  };

  return (
    <>
      {contextHolder}
      <div className="space-y-6">
      {/* Welcome Section */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg shadow-lg p-6 text-white"
      >
        <h1 className="text-2xl font-bold mb-2">
          Welcome, {user?.firstName || 'Admin'}!
        </h1>
        <p className="text-purple-100">System overview and management</p>
      </motion.div>

      {/* Stats Cards */}
      {error ? (
        renderError()
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-8">
          {statsCards.map((card, index) => (
            <AnimatePresence key={card.title}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.1 }}
              >
                {renderStatCard(card)}
              </motion.div>
            </AnimatePresence>
          ))}
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2">
          <Card 
            title={
              <div className="flex items-center">
                <FiBarChart2 className="mr-2" />
                <span>User Growth</span>
              </div>
            }
            className="h-full"
            extra={
              <div className="flex items-center text-sm text-gray-500">
                <span className="w-3 h-3 rounded-full bg-purple-500 mr-1"></span>
                <span className="mr-4">New Users</span>
                <span className="w-3 h-3 rounded-full bg-blue-500 mr-1"></span>
                <span>Total Users</span>
              </div>
            }
          >
            {loading ? (
              renderLoading()
            ) : dashboardData.analytics?.userGrowth?.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <LineChart
                  data={dashboardData.analytics.userGrowth}
                  margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis 
                    dataKey="month" 
                    tick={{ fontSize: 12 }}
                  />
                  <YAxis />
                  <Tooltip 
                    formatter={(value) => [value, 'Users']}
                    labelFormatter={(label) => `Month: ${label}`}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="users" 
                    name="New Users"
                    stroke="#8b5cf6" 
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    activeDot={{ r: 6 }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="total" 
                    name="Total Users"
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <Empty 
                description="No data available" 
                className="flex flex-col items-center justify-center h-64"
              />
            )}
          </Card>
        </div>
        
        <div>
          <Card 
            title={
              <div className="flex items-center">
                <FiServer className="mr-2" />
                <span>System Status</span>
              </div>
            }
            className="h-full"
          >
            {loading ? (
              renderLoading()
            ) : dashboardData.systemStats ? (
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center">
                      <FiCpu className="text-gray-500 mr-2" />
                      <span className="text-sm font-medium">CPU Usage</span>
                    </div>
                    <span className="text-sm font-medium">
                      {dashboardData.systemStats.cpu?.current || 'N/A'}
                    </span>
                  </div>
                  <Progress 
                    percent={parseFloat(dashboardData.systemStats.cpu?.current || '0')} 
                    status={parseFloat(dashboardData.systemStats.cpu?.current || '0') > 80 ? 'exception' : 'normal'}
                    strokeColor={parseFloat(dashboardData.systemStats.cpu?.current || '0') > 80 ? '#ef4444' : '#3b82f6'}
                    showInfo={false}
                  />
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center">
                      <FiDatabase className="text-gray-500 mr-2" />
                      <span className="text-sm font-medium">Memory Usage</span>
                    </div>
                    <span className="text-sm font-medium">
                      {dashboardData.systemStats.memory?.used} / {dashboardData.systemStats.memory?.total}
                    </span>
                  </div>
                  <Progress 
                    percent={dashboardData.systemStats.memory?.usage || 0} 
                    status={dashboardData.systemStats.memory?.usage > 80 ? 'exception' : 'normal'}
                    strokeColor={dashboardData.systemStats.memory?.usage > 80 ? '#ef4444' : '#10b981'}
                    showInfo={false}
                  />
                </div>
                
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <div className="flex items-center">
                      <FiHardDrive className="text-gray-500 mr-2" />
                      <span className="text-sm font-medium">Storage Usage</span>
                    </div>
                    <span className="text-sm font-medium">
                      {dashboardData.systemStats.storage?.used} / {dashboardData.systemStats.storage?.total}
                    </span>
                  </div>
                  <Progress 
                    percent={dashboardData.systemStats.storage?.usage || 0} 
                    status={dashboardData.systemStats.storage?.usage > 80 ? 'exception' : 'normal'}
                    strokeColor={dashboardData.systemStats.storage?.usage > 80 ? '#ef4444' : '#f59e0b'}
                    showInfo={false}
                  />
                </div>
                
                <div className="pt-4 border-t border-gray-100">
                  <div className="flex justify-between text-sm text-gray-500 mb-1">
                    <span>Uptime</span>
                    <span>{dashboardData.systemStats.uptime || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-500">
                    <span>Active Sessions</span>
                    <span>{dashboardData.systemStats.activeSessions || 0}</span>
                  </div>
                </div>
              </div>
            ) : (
              <Empty 
                description="No system data available" 
                className="flex flex-col items-center justify-center h-64"
              />
            )}
          </Card>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Status */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-lg shadow-sm p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <FiServer className="mr-2" /> System Status
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card 
              title={
                <div className="flex items-center">
                  <FiUsers className="mr-2" />
                  <span>Recent Users</span>
                </div>
              }
            >
              <div className="space-y-3">
                {(dashboardData?.recentUsers || []).slice(0, 5).map((user) => (
                  <div key={user.id} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                      <FiUser className="w-4 h-4 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">{user.name}</p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </div>
                ))}
                {(!dashboardData?.recentUsers || dashboardData.recentUsers.length === 0) && (
                  <p className="text-sm text-gray-500 text-center py-4">No recent users</p>
                )}
              </div>
            </Card>
          </div>
        </motion.div>

        {/* Recent Activities */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white rounded-lg shadow-sm p-6"
        >
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Activities</h3>
          <div className="space-y-3">
            {(dashboardData?.recentActivities || []).slice(0, 5).map((activity) => (
              <motion.div 
                key={activity.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded"
              >
                <div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
                  <FiActivity className="w-4 h-4 text-purple-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">
                    <span className="font-semibold">{activity.user}</span> {activity.action}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {activity.time ? formatDistanceToNow(activity.time) : 'Recently'}
                  </p>
                </div>
              </motion.div>
            ))}
            {(!dashboardData?.recentActivities || dashboardData.recentActivities.length === 0) && (
              <p className="text-sm text-gray-500 text-center py-4">No recent activities</p>
            )}
          </div>
        </motion.div>
      </div>
      </div>
    </>
  );
};

export default AdminDashboard;
