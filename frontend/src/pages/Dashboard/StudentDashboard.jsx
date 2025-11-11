import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getStudentDashboard } from '../../api/dashboardApi';
import { getStudentPerformance } from '../../api/gradebookApi';
import Loader from '../../components/Loader';
import useAuth from '../../hooks/useAuth';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip
} from 'recharts';
import { FiBookOpen, FiClock, FiAward, FiEdit3 } from 'react-icons/fi';

const StudentDashboard = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboardData, setDashboardData] = useState(null);
  const [performanceData, setPerformanceData] = useState(null);

  useEffect(() => {
    const fetchAll = async () => {
      if (!user || !user._id) {
        setError('User not found');
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        // Fetch both dashboard and performance data concurrently
        const [dashboardResp, performanceResp] = await Promise.allSettled([
          getStudentDashboard(),
          getStudentPerformance(user._id)
        ]);

        if (dashboardResp.status === 'fulfilled') {
          setDashboardData(dashboardResp.value?.data || dashboardResp.value || {});
        } else {
          console.error('Dashboard fetch failed', dashboardResp.reason);
          setDashboardData({});
        }

        if (performanceResp.status === 'fulfilled') {
          setPerformanceData(performanceResp.value?.data || performanceResp.value || {});
        } else {
          console.error('Performance fetch failed', performanceResp.reason);
          setPerformanceData({});
        }
      } catch (err) {
        console.error('Unexpected error loading student dashboard:', err);
        setError(err.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [user]);

  // --- Render Handlers ---

  if (loading) return <div className="min-h-[300px] flex items-center justify-center"><Loader /></div>;

  if (error) {
    return (
      <div className="min-h-[300px] flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-500 mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="px-4 py-2 bg-blue-600 text-white rounded">Retry</button>
        </div>
      </div>
    );
  }

  // --- Data Preparation ---
  const stats = [
    { 
      title: 'My Courses', 
      value: performanceData?.totalCourses ?? dashboardData?.coursesEnrolled ?? 0, 
      icon: <FiBookOpen /> 
    },
    { 
      title: 'Pending Assignments', 
      value: dashboardData?.assignmentsPending ?? 0, 
      icon: <FiClock /> 
    },
    { 
      title: 'Average Grade', 
      // Use averagePercentage from performanceData, rounding it, or fallback to overallGrade from dashboardData
      value: performanceData?.averagePercentage ? Math.round(performanceData.averagePercentage) : (dashboardData?.overallGrade ?? 'N/A'), 
      icon: <FiAward /> 
    },
    { 
      title: 'Upcoming Quizzes', 
      value: dashboardData?.upcomingQuizzes ?? 0, 
      icon: <FiEdit3 /> 
    }
  ];

  const chartData = (performanceData?.courses || []).map(c => ({ 
    name: c.courseName || 'Course', 
    grade: c.percentage ?? 0 // Use percentage for the grade value
  }));

  // --- Main Render ---
  return (
    <div className="max-w-[1400px] mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Student Dashboard</h1>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {stats.map((s, idx) => (
          <div key={idx} className="bg-white p-4 rounded shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{s.title}</p>
                <p className="text-2xl font-bold">{s.value}</p>
              </div>
              <div className="text-2xl text-blue-600">{s.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts and Deadlines Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Performance Chart */}
        <div className="bg-white p-6 rounded shadow">
          <h2 className="text-lg font-semibold mb-4">Performance Overview</h2>
          {(!chartData || chartData.length === 0) ? (
            <p className="text-gray-500">No performance data available.</p>
          ) : (
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="grade" stroke="#8884d8" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="bg-white p-6 rounded shadow">
          <h2 className="text-lg font-semibold mb-4">Upcoming Deadlines</h2>
          {Array.isArray(dashboardData?.upcomingAssignments) && dashboardData.upcomingAssignments.length > 0 ? (
            <ul className="space-y-3">
              {dashboardData.upcomingAssignments.map((a, i) => (
                <li key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                  <div>
                    <p className="font-medium">{a.title}</p>
                    <p className="text-xs text-gray-500">Due {new Date(a.dueDate).toLocaleString()}</p>
                  </div>
                  {/* Basic check for 'Upcoming' vs 'Past' based on the due date */}
                  <div className="text-sm text-gray-500">{new Date(a.dueDate) > new Date() ? 'Upcoming' : 'Past'}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-gray-500">No upcoming assignments.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;