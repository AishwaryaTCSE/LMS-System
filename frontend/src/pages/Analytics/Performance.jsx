// Performance.jsx
import React, { useState, useEffect } from 'react';
import { getAnalyticsReport, getStudentPerformance, getCourseProgress } from '../../api/analyticsApi';
import Loader from '../../components/Loader';
import { Bar, Pie, Doughnut } from 'react-chartjs-2';
import 'chart.js/auto';
import { FiUsers, FiBook, FiAward, FiClock, FiTrendingUp } from 'react-icons/fi';

const Performance = () => {
  const [analytics, setAnalytics] = useState({
    summary: {},
    studentPerformance: [],
    courseStats: [],
    gradeDistribution: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timeRange, setTimeRange] = useState('30'); // last 30 days by default
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const [analyticsRes, studentRes, courseRes] = await Promise.all([
          getAnalyticsReport(timeRange),
          getStudentPerformance(),
          getCourseProgress()
        ]);

        if (analyticsRes.success) {
          setAnalytics({
            ...analyticsRes.data,
            studentPerformance: studentRes.data || [],
            courseStats: courseRes.data || []
          });
        } else {
          setError(analyticsRes.message || 'Failed to load analytics');
        }
      } catch (err) {
        setError(err.message || 'Something went wrong');
        console.error('Analytics error:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, [timeRange]);

  if (loading) return <Loader />;
  if (error) return <div className="p-6 text-red-500">{error}</div>;

  const { summary, studentPerformance, courseStats, gradeDistribution } = analytics;

  const activityData = {
    labels: studentPerformance?.map(s => s.name) || [],
    datasets: [
      {
        label: 'Average Score',
        data: studentPerformance?.map(s => s.averageScore) || [],
        backgroundColor: 'rgba(79, 70, 229, 0.6)',
        borderColor: 'rgba(79, 70, 229, 1)',
        borderWidth: 1,
      },
    ],
  };

  const courseProgressData = {
    labels: courseStats?.map(c => c.name) || [],
    datasets: [
      {
        label: 'Completion %',
        data: courseStats?.map(c => c.completionRate) || [],
        backgroundColor: [
          'rgba(255, 99, 132, 0.6)',
          'rgba(54, 162, 235, 0.6)',
          'rgba(255, 206, 86, 0.6)',
          'rgba(75, 192, 192, 0.6)',
          'rgba(153, 102, 255, 0.6)',
        ],
      },
    ],
  };

  const gradeData = {
    labels: gradeDistribution?.map(g => g.grade) || [],
    datasets: [
      {
        data: gradeDistribution?.map(g => g.count) || [],
        backgroundColor: [
          '#10B981', // Green for A
          '#3B82F6', // Blue for B
          '#F59E0B', // Yellow for C
          '#EF4444', // Red for D/F
        ],
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      tooltip: {
        callbacks: {
          label: function(context) {
            return `${context.dataset.label}: ${context.raw}%`;
          }
        }
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        max: 100,
        ticks: {
          callback: function(value) {
            return value + '%';
          }
        }
      },
    },
  };

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
        <div className="flex items-center space-x-4">
          <select 
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="p-2 border rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-50 text-blue-600 mr-4">
              <FiUsers className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Active Students</p>
              <p className="text-2xl font-bold">{summary.activeStudents || 0}</p>
              <p className="text-xs text-green-500 flex items-center">
                <FiTrendingUp className="mr-1" />
                {summary.studentGrowth || 0}% from last period
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-50 text-purple-600 mr-4">
              <FiBook className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Active Courses</p>
              <p className="text-2xl font-bold">{summary.activeCourses || 0}</p>
              <p className="text-xs text-green-500">
                {summary.courseCompletionRate || 0}% completion rate
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-50 text-green-600 mr-4">
              <FiAward className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Avg. Score</p>
              <p className="text-2xl font-bold">{summary.averageScore || 0}%</p>
              <p className="text-xs text-gray-500">
                {summary.assignmentsGraded || 0} assignments graded
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-100">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-amber-50 text-amber-600 mr-4">
              <FiClock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm text-gray-500">Avg. Study Time</p>
              <p className="text-2xl font-bold">{summary.avgStudyTime || 0}h</p>
              <p className="text-xs text-gray-500">per week</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'overview'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('students')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'students'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Students
          </button>
          <button
            onClick={() => setActiveTab('courses')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'courses'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Courses
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-8">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div>
              <h3 className="text-lg font-medium mb-4">Student Performance</h3>
              <div className="h-80">
                <Bar data={activityData} options={chartOptions} />
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <h3 className="text-lg font-medium mb-4">Course Progress</h3>
                <div className="h-64">
                  <Doughnut data={courseProgressData} options={chartOptions} />
                </div>
              </div>
              <div>
                <h3 className="text-lg font-medium mb-4">Grade Distribution</h3>
                <div className="h-64">
                  <Pie data={gradeData} options={chartOptions} />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'students' && (
          <div>
            <h3 className="text-lg font-medium mb-4">Student Performance</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Courses</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Avg. Score</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Progress</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Last Active</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {(studentPerformance || []).map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                            <span className="text-gray-600">{student.name.charAt(0)}</span>
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{student.name}</div>
                            <div className="text-sm text-gray-500">{student.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {student.enrolledCourses?.length || 0} courses
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          student.averageScore >= 70 ? 'bg-green-100 text-green-800' : 
                          student.averageScore >= 50 ? 'bg-yellow-100 text-yellow-800' : 
                          'bg-red-100 text-red-800'
                        }`}>
                          {student.averageScore || 0}%
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="w-full bg-gray-200 rounded-full h-2.5">
                          <div 
                            className="bg-blue-600 h-2.5 rounded-full" 
                            style={{ width: `${student.completionRate || 0}%` }}
                          ></div>
                        </div>
                        <span className="text-xs text-gray-500 mt-1">{student.completionRate || 0}% complete</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(student.lastActive).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'courses' && (
          <div>
            <h3 className="text-lg font-medium mb-4">Course Analytics</h3>
            <div className="space-y-6">
              {(courseStats || []).map((course) => (
                <div key={course.id} className="border rounded-lg overflow-hidden">
                  <div className="p-4 bg-gray-50 border-b">
                    <h4 className="font-medium">{course.name}</h4>
                    <p className="text-sm text-gray-500">{course.instructor}</p>
                  </div>
                  <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Enrolled Students</p>
                      <p className="font-medium">{course.enrolledStudents}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Completion Rate</p>
                      <div className="flex items-center">
                        <div className="w-full bg-gray-200 rounded-full h-2.5 mr-2">
                          <div 
                            className="bg-green-500 h-2.5 rounded-full" 
                            style={{ width: `${course.completionRate}%` }}
                          ></div>
                        </div>
                        <span className="text-sm">{course.completionRate}%</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Avg. Score</p>
                      <p className="font-medium">{course.averageScore}%</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Export Button */}
      <div className="flex justify-end">
        <button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
          Export Report
        </button>
      </div>
    </div>
  );
};

export default Performance;
