import React, { useState, useEffect, useCallback } from 'react';
import { getUserProfile } from '../../api/authApi';
import Loader from '../../components/Loader';
import ErrorBoundary from '../../components/ErrorBoundary';
import { Button, Alert, Avatar } from 'flowbite-react';
import { FaUserCircle, FaSync } from 'react-icons/fa';

// Skeleton loader for profile
const ProfileSkeleton = () => (
  <div className="animate-pulse space-y-4">
    <div className="h-8 bg-gray-200 rounded w-1/3"></div>
    <div className="h-4 bg-gray-200 rounded w-1/2"></div>
    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
  </div>
);

const ProfileView = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchProfile = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }
      
      setError(null);
      const data = await getUserProfile();
      
      // Validate profile data
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid profile data received');
      }
      
      // Ensure required fields have default values
      const safeProfile = {
        firstName: data.firstName || 'User',
        lastName: data.lastName || '',
        email: data.email || 'No email provided',
        role: data.role || 'user',
        courses: Array.isArray(data.courses) ? data.courses : [],
        avatar: data.avatar || null,
        ...data // Spread any additional fields
      };
      
      setProfile(safeProfile);
      return safeProfile;
      
    } catch (err) {
      console.error('Profile fetch error:', err);
      setError({
        message: err.response?.data?.message || err.message || 'Failed to load profile',
        status: err.response?.status || 500
      });
      return null;
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);
  
  const handleRefresh = async () => {
    const data = await fetchProfile(true);
    if (data) {
      // Optional: Show success message
    }
  };

  // Show loading state
  if (loading && !isRefreshing) return <ProfileSkeleton />;
  
  // Show error state
  if (error) {
    return (
      <div className="p-6">
        <Alert color="failure">
          <div className="flex items-center justify-between">
            <span>{error.message}</span>
            <Button size="xs" color="light" onClick={handleRefresh} disabled={isRefreshing}>
              <FaSync className={`mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Try Again'}
            </Button>
          </div>
        </Alert>
      </div>
    );
  }
  
  // Handle case where profile is still null after loading
  if (!profile) {
    return (
      <div className="p-6">
        <Alert color="warning">
          No profile data available. Please try refreshing the page.
        </Alert>
      </div>
    );
  }

  // Safe access to profile data
  const { firstName, lastName, email, role, courses = [], avatar } = profile;
  const fullName = `${firstName || ''} ${lastName || ''}`.trim() || 'User';
  const enrolledCoursesCount = courses.length;

  return (
    <ErrorBoundary>
      <div className="min-h-screen p-4 md:p-6 bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50">
        <div className="max-w-4xl mx-auto">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl md:text-3xl font-bold text-gray-800">My Profile</h1>
            <Button 
              color="light" 
              size="sm" 
              onClick={handleRefresh} 
              disabled={isRefreshing}
              title="Refresh profile"
            >
              <FaSync className={`mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
          
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            {/* Profile Header */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
              <div className="flex flex-col md:flex-row items-center md:items-end space-y-4 md:space-y-0 md:space-x-6">
                <div className="relative">
                  {avatar ? (
                    <img 
                      src={avatar} 
                      alt={fullName}
                      className="w-24 h-24 md:w-32 md:h-32 rounded-full border-4 border-white/50 object-cover"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = '/default-avatar.png';
                      }}
                    />
                  ) : (
                    <FaUserCircle className="w-24 h-24 md:w-32 md:h-32 text-white/80" />
                  )}
                </div>
                <div className="text-center md:text-left">
                  <h2 className="text-2xl md:text-3xl font-bold">{fullName}</h2>
                  <p className="text-blue-100">{email}</p>
                  <span className="inline-block mt-2 px-3 py-1 bg-white/20 rounded-full text-sm font-medium">
                    {role?.toUpperCase() || 'USER'}
                  </span>
                </div>
              </div>
            </div>
            
            {/* Profile Details */}
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Account Information */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="text-lg font-semibold mb-3 text-gray-800">Account Information</h3>
                  <dl className="space-y-3">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Full Name</dt>
                      <dd className="mt-1 text-gray-900">{fullName || 'Not provided'}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Email Address</dt>
                      <dd className="mt-1 text-gray-900 break-all">{email || 'Not provided'}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Account Type</dt>
                      <dd className="mt-1 text-gray-900 capitalize">{role || 'User'}</dd>
                    </div>
                  </dl>
                </div>
                
                {/* Course Enrollment */}
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-lg font-semibold text-gray-800">Course Enrollment</h3>
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                      {enrolledCoursesCount} {enrolledCoursesCount === 1 ? 'Course' : 'Courses'}
                    </span>
                  </div>
                  
                  {enrolledCoursesCount > 0 ? (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                      {courses.map((course) => (
                        <div 
                          key={course.id} 
                          className="p-3 bg-white rounded-lg border border-gray-100 hover:shadow-sm transition-shadow"
                        >
                          <h4 className="font-medium text-gray-900">{course.title || 'Untitled Course'}</h4>
                          {course.progress !== undefined && (
                            <div className="mt-2">
                              <div className="flex justify-between text-xs text-gray-500 mb-1">
                                <span>Progress</span>
                                <span>{Math.round(course.progress * 100)}%</span>
                              </div>
                              <div className="w-full bg-gray-200 rounded-full h-1.5">
                                <div 
                                  className="bg-blue-600 h-1.5 rounded-full" 
                                  style={{ width: `${course.progress * 100}%` }}
                                ></div>
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6 text-gray-500">
                      <p>You are not enrolled in any courses yet.</p>
                      <Button color="blue" size="sm" className="mt-3" onClick={() => navigate('/courses')}>
                        Browse Courses
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Additional sections can be added here */}
              
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
};

// Add PropTypes for better development experience
import PropTypes from 'prop-types';

ProfileView.propTypes = {
  // Add any props if needed
};

export default React.memo(ProfileView);
