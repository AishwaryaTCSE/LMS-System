import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiPlus, FiClock, FiCalendar, FiChevronRight, FiArrowLeft } from 'react-icons/fi';
import { getAssignments, getCourseAssignments } from '../../api/assignmentApi';
import Loader from '../../components/Loader';
import EmptyState from '../../components/EmptyState';
import { formatDistanceToNow } from 'date-fns';
import useAuth from '../../hooks/useAuth';

const AssignmentList = ({ studentView = false }) => {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [course, setCourse] = useState(null);
  const { user } = useAuth();
  const { courseId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAssignments = async () => {
      try {
        setLoading(true);
        let data = [];
        
        if (studentView) {
          // Fetch all courses for the student and their assignments
          // This is a simplified version - you might need to adjust based on your API
          const response = await getAssignments({ studentId: user?._id });
          data = response.assignments || [];
        } 
        // If no courseId is provided and user is a student, show an error
        else if (!courseId) {
          if (user?.role === 'student') {
            setError('Please access assignments through your course page.');
            return;
          }
          // For instructors/admins, fetch all assignments
          data = await getAssignments();
        } else {
          // Fetch assignments for a specific course
          const response = await getCourseAssignments(courseId);
          data = response.assignments || [];
          if (response.course) {
            setCourse(response.course);
          }
        }
        
        // Sort assignments by due date (nearest first) if we have any
        const sortedAssignments = data.sort(
          (a, b) => new Date(a.dueDate) - new Date(b.dueDate)
        );
        setAssignments(sortedAssignments);
      } catch (error) {
        console.error('Error fetching assignments:', error);
        setError('Failed to load assignments. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchAssignments();
  }, [courseId]);

  const getStatusBadge = (dueDate) => {
    const today = new Date();
    const due = new Date(dueDate);
    const diffTime = due - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { text: 'Overdue', color: 'bg-red-100 text-red-800' };
    if (diffDays === 0) return { text: 'Due Today', color: 'bg-yellow-100 text-yellow-800' };
    if (diffDays <= 3) return { text: 'Due Soon', color: 'bg-blue-100 text-blue-800' };
    return { text: 'Upcoming', color: 'bg-green-100 text-green-800' };
  };

  const getCreateUrl = () => {
    if (courseId) {
      return `/courses/${courseId}/assignments/new`;
    }
    return user?.role === 'instructor' ? '/instructor/assignments/create' : '#';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 border-l-4 border-red-500 p-4">
          <div className="flex">
            <div className="ml-3">
              <p className="text-sm text-red-700">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-2 text-sm font-medium text-red-700 hover:text-red-600"
              >
                Try again →
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          {courseId && (
            <button
              onClick={() => navigate(-1)}
              className="inline-flex items-center text-sm font-medium text-gray-600 hover:text-gray-900 mb-4"
            >
              <FiArrowLeft className="mr-2 h-5 w-5" />
              Back to Course
            </button>
          )}
          <div className="sm:flex sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {course ? course.title : (studentView ? 'My Assignments' : 'All Assignments')}
              </h1>
              <p className="mt-2 text-sm text-gray-600">
                {course 
                  ? `Assignments for ${course.title}` 
                  : studentView 
                    ? 'View and submit your assignments' 
                    : 'Manage and track all assignments'}
              </p>
            </div>
            {!studentView && (user?.role === 'instructor' || user?.role === 'admin') && (
              <div className="mt-4 sm:mt-0">
                <Link
                  to={getCreateUrl()}
                  className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <FiPlus className="-ml-1 mr-2 h-5 w-5" />
                  Create Assignment
                </Link>
              </div>
            )}
          </div>
        </div>

        {assignments.length === 0 ? (
          <EmptyState 
            title="No assignments found"
            description={studentView 
              ? "You don't have any assignments yet. Check back later!" 
              : "Create your first assignment to get started."}
            action={
              !studentView && user?.role === 'instructor' ? (
                <Link
                  to={getCreateUrl()}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
                >
                  <FiPlus className="-ml-1 mr-2 h-5 w-5" />
                  New Assignment
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="bg-white shadow overflow-hidden sm:rounded-md">
            <ul className="divide-y divide-gray-200">
              {assignments.map((assignment) => {
                const status = getStatusBadge(assignment.dueDate);
                return (
                  <li key={assignment._id} className="hover:bg-gray-50">
                    <Link 
                      to={`/assignments/${assignment._id}${!studentView ? '/edit' : ''}`}
                      className="block hover:bg-gray-50"
                    >
                      <div className="px-4 py-4 sm:px-6">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-indigo-600 truncate">
                            {assignment.title}
                          </p>
                          <div className="ml-2 flex-shrink-0 flex">
                            <p className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${status.color}`}>
                              {status.text}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2 sm:flex sm:justify-between">
                          <div className="sm:flex">
                            <p className="flex items-center text-sm text-gray-500">
                              <FiCalendar className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                              Due {new Date(assignment.dueDate).toLocaleDateString()}
                            </p>
                            <p className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0 sm:ml-6">
                              <FiClock className="flex-shrink-0 mr-1.5 h-5 w-5 text-gray-400" />
                              {formatDistanceToNow(new Date(assignment.dueDate), { addSuffix: true })}
                            </p>
                          </div>
                          <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                            <FiChevronRight className="h-5 w-5 text-gray-400" />
                            <p className="ml-1">
                              {studentView ? 'View' : 'Manage'} assignment
                            </p>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default AssignmentList;