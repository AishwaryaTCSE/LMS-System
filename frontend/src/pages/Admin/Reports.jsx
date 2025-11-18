// frontend/src/pages/Admin/Reports.jsx
import React, { useState, useEffect } from 'react';
import { FiDownload, FiFilter, FiBarChart2, FiUsers, FiBook, FiDollarSign, FiRefreshCw } from 'react-icons/fi';
import BaseAdminPage from './BaseAdminPage';
import { Line, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend } from 'chart.js';
import api from '../../services/api';
import { message, Spin, Button, Card, Row, Col, Tabs } from 'antd';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

const Reports = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Fetch report data
const fetchReportData = async () => {
  try {
    setLoading(true);
    setError(null);
    const response = await api.get('/analytics/report');
    
    // Extract data from the response
    const { 
      summary = {},
      userGrowth = { months: [], newStudents: [], newInstructors: [] },
      topCourses = []
    } = response.data.data || {};

    // Set the report data with proper fallbacks
    setReportData({
      totalStudents: summary.totalStudents || 0,
      totalInstructors: summary.totalInstructors || 0,
      totalCourses: summary.totalCourses || 0,
      totalEnrollments: summary.totalEnrollments || 0,
      userGrowth: {
        months: userGrowth.months || [],
        newStudents: userGrowth.newStudents || [],
        newInstructors: userGrowth.newInstructors || []
      },
      topCourses: Array.isArray(topCourses) ? topCourses : []
    });
  } catch (err) {
    console.error('Error fetching report data:', err);
    setError('Failed to load report data. Please try again.');
    message.error('Failed to load report data');
  } finally {
    setLoading(false);
  }
};

  useEffect(() => {
    fetchReportData();
    
    // Refresh data every 5 minutes
    const interval = setInterval(fetchReportData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []); 

  // Chart data
  const userData = {
    labels: reportData?.userGrowth?.months || ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        label: 'New Students',
        data: reportData?.userGrowth?.newStudents || [0, 0, 0, 0, 0, 0],
        borderColor: 'rgb(99, 102, 241)',
        backgroundColor: 'rgba(99, 102, 241, 0.5)',
        tension: 0.3,
        fill: true,
      },
      {
        label: 'New Instructors',
        data: reportData?.userGrowth?.newInstructors || [0, 0, 0, 0, 0, 0],
        borderColor: 'rgb(236, 72, 153)',
        backgroundColor: 'rgba(236, 72, 153, 0.5)',
        tension: 0.3,
        fill: true,
      },
    ],
  };

  const courseData = {
    labels: reportData?.topCourses?.map(course => course.title) || ['Course 1', 'Course 2', 'Course 3'],
    datasets: [
      {
        label: 'Enrollments',
        data: reportData?.topCourses?.map(course => course.enrollments) || [0, 0, 0],
        backgroundColor: 'rgba(99, 102, 241, 0.5)',
      },
    ],
  };

  // Chart options
  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
      },
      tooltip: {
        mode: 'index',
        intersect: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          precision: 0
        }
      }
    }
  };

  const barChartOptions = {
    ...chartOptions,
    indexAxis: 'y',
    elements: {
      bar: {
        borderWidth: 2,
      },
    },
  };

  // Prepare tab items
  const items = [
    {
      key: 'overview',
      label: 'Overview',
      children: (
        <div className="space-y-6">
          <Row gutter={[16, 16]} className="mb-6">
            <Col xs={24} sm={12} md={6}>
              <Card className="h-full">
                <div className="flex items-center">
                  <div className="p-3 rounded-full bg-indigo-100 text-indigo-600">
                    <FiUsers className="h-6 w-6" />
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-500">Total Students</div>
                    <div className="text-2xl font-semibold text-gray-900">
                      {reportData?.totalStudents?.toLocaleString() || '0'}
                    </div>
                  </div>
                </div>
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card className="h-full">
                <div className="flex items-center">
                  <div className="p-3 rounded-full bg-pink-100 text-pink-600">
                    <FiUsers className="h-6 w-6" />
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-500">Total Instructors</div>
                    <div className="text-2xl font-semibold text-gray-900">
                      {reportData?.totalInstructors?.toLocaleString() || '0'}
                    </div>
                  </div>
                </div>
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card className="h-full">
                <div className="flex items-center">
                  <div className="p-3 rounded-full bg-green-100 text-green-600">
                    <FiBook className="h-6 w-6" />
                  </div>
                  <div className="ml-4">
                    <div className="text-sm font-medium text-gray-500">Total Courses</div>
                    <div className="text-2xl font-semibold text-gray-900">
                      {reportData?.totalCourses?.toLocaleString() || '0'}
                    </div>
                  </div>
                </div>
              </Card>
            </Col>
          </Row>
          <Row gutter={[16, 16]}>
            <Col span={24} lg={12}>
              <Card title="User Growth" className="h-full">
                <div className="h-80">
                  <Line data={userData} options={chartOptions} />
                </div>
              </Card>
            </Col>
            <Col span={24} lg={12}>
              <Card title="Top Courses" className="h-full">
                <div className="h-80">
                  <Bar data={courseData} options={barChartOptions} />
                </div>
              </Card>
            </Col>
          </Row>
        </div>
      ),
    },
    {
      key: 'users',
      label: 'Users',
      children: (
        <Card>
          <div className="h-96">
            <Line 
              data={userData} 
              options={{
                ...chartOptions,
                plugins: {
                  ...chartOptions.plugins,
                  title: {
                    display: true,
                    text: 'User Growth Over Time',
                    font: { size: 16 }
                  }
                }
              }} 
            />
          </div>
        </Card>
      ),
    },
    {
      key: 'courses',
      label: 'Courses',
      children: (
        <Card>
          <div className="h-96">
            <Bar 
              data={courseData} 
              options={{
                ...barChartOptions,
                indexAxis: 'x',
                plugins: {
                  ...barChartOptions.plugins,
                  title: {
                    display: true,
                    text: 'Top Courses by Enrollments',
                    font: { size: 16 }
                  }
                }
              }} 
            />
          </div>
        </Card>
      ),
    },
    {
      key: 'revenue',
      label: 'Revenue',
      children: (
        <Card>
          <div className="h-96 flex items-center justify-center">
            <div className="text-center">
              <FiDollarSign className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900">Revenue Analytics</h3>
              <p className="mt-1 text-gray-500">Revenue tracking will be available in the next update.</p>
            </div>
          </div>
        </Card>
      ),
    },
  ];

  return (
    <BaseAdminPage
      title="Reports"
      subtitle={
        <span className="flex items-center">
          <span>Analytics Dashboard</span>
          <Button
            type="text"
            icon={<FiRefreshCw className={`mr-1 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchReportData}
            disabled={loading}
            className="ml-2"
            size="small"
          >
            {loading ? 'Refreshing...' : 'Refresh'}
          </Button>
        </span>
      }
    >
      {error && (
        <div className="bg-red-50 border-l-4 border-red-400 p-4 mb-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <div className="text-sm text-red-700">{error}</div>
            </div>
          </div>
        </div>
      )}

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={items}
        className="bg-white p-4 rounded-lg shadow"
        tabBarExtraContent={{
          right: (
            <Button
              type="text"
              icon={<FiRefreshCw className={loading ? 'animate-spin' : ''} />}
              onClick={fetchReportData}
              disabled={loading}
              className="flex items-center"
            >
              {loading ? 'Refreshing...' : 'Refresh Data'}
            </Button>
          ),
        }}
      />
    </BaseAdminPage>
  );
};

export default Reports;