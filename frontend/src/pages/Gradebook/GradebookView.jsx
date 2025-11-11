import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  getGradebookView, 
  updateGrade, 
  batchUpdateGrades, 
  exportGrades,
  getGradeStatistics
} from '../../api/gradebookApi';
import { useAuth } from '../../contexts/AuthContext';
import Loader from '../../components/Loader';
import ErrorBoundary from '../../components/ErrorBoundary';
import { 
  Table, 
  Button, 
  Select, 
  TextInput, 
  Badge, 
  Modal, 
  Alert,
  Spinner,
  Tabs,
  Card,
  Progress
} from 'flowbite-react';
import { 
  FaFileExport, 
  FaFilter, 
  FaSearch, 
  FaSort, 
  FaSortUp, 
  FaSortDown,
  FaChartLine,
  FaUserGraduate,
  FaClipboardCheck,
  FaInfoCircle,
  FaExclamationTriangle,
  FaSync
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import GradeStatistics from './GradeStatistics';
import PropTypes from 'prop-types';

// Skeleton Loader Component
const GradebookSkeleton = () => (
  <div className="space-y-4">
    <div className="flex justify-between items-center">
      <div className="h-8 bg-gray-200 rounded-md w-64"></div>
      <div className="h-10 bg-gray-200 rounded-md w-48"></div>
    </div>
    <div className="h-12 bg-gray-200 rounded-md"></div>
    <div className="space-y-2">
      {[...Array(5)].map((_, i) => (
        <div key={i} className="h-16 bg-gray-100 rounded-md animate-pulse"></div>
      ))}
    </div>
  </div>
);

// Error State Component
const ErrorState = ({ message, onRetry }) => (
  <div className="text-center p-8 bg-red-50 rounded-lg">
    <FaExclamationTriangle className="mx-auto h-12 w-12 text-red-400" />
    <h3 className="mt-2 text-lg font-medium text-red-800">Something went wrong</h3>
    <p className="mt-1 text-sm text-red-700">{message || 'Failed to load gradebook data'}</p>
    <div className="mt-4">
      <Button color="red" onClick={onRetry}>
        <FaSync className="mr-2" />
        Retry
      </Button>
    </div>
  </div>
);

const GradebookView = () => {
  const { courseId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  // State management
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(0);
  const [gradebookData, setGradebookData] = useState({
    students: [],
    assignments: [],
    grades: {},
    categories: [],
    statistics: null
  });
  
  // Track loading states for different operations
  const [loadingStates, setLoadingStates] = useState({
    fetchingData: true,
    updatingGrades: false,
    exporting: false,
    refreshing: false
  });
  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    status: 'all'
  });
  const [sortConfig, setSortConfig] = useState({
    key: 'name',
    direction: 'asc'
  });
  const [editingGrade, setEditingGrade] = useState(null);
  const [gradeForm, setGradeForm] = useState({ score: '', feedback: '' });
  const [showGradeModal, setShowGradeModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [activeTab, setActiveTab] = useState('grades');

  // Fetch gradebook data
  const fetchGradebookData = useCallback(async (isRetry = false) => {
    try {
      setLoadingStates(prev => ({ ...prev, fetchingData: true }));
      setError(null);
      
      if (isRetry) {
        setLoadingStates(prev => ({ ...prev, refreshing: true }));
      }

      // Simulate progress for better UX
      const updateProgress = (value) => {
        setProgress(prev => Math.min(prev + value, 90)); // Cap at 90% until complete
      };

      updateProgress(10);
      
      const [data, stats] = await Promise.all([
        getGradebookView(courseId, { include: 'categories' })
          .then(result => {
            updateProgress(40);
            return result;
          })
          .catch(err => {
            console.error('Error fetching gradebook view:', err);
            throw new Error('Failed to load gradebook data');
          }),
          
        getGradeStatistics(courseId)
          .then(result => {
            updateProgress(80);
            return result;
          })
          .catch(err => {
            console.error('Error fetching grade statistics:', err);
            // Don't fail the entire request if stats fail
            return null;
          })
      ]);
      
      setGradebookData({
        ...data,
        statistics: stats || { error: 'Failed to load statistics' }
      });
      
      setProgress(100);
      
      if (isRetry) {
        toast.success('Gradebook refreshed successfully');
      }
      
    } catch (error) {
      console.error('Error in fetchGradebookData:', error);
      setError({
        message: error.message || 'Failed to load gradebook data',
        timestamp: new Date().toISOString()
      });
      
      if (!isRetry) {
        toast.error(error.message || 'Failed to load gradebook data');
      }
      
      // Rethrow to be caught by error boundary
      throw error;
      
    } finally {
      setLoadingStates(prev => ({
        ...prev,
        fetchingData: false,
        refreshing: false
      }));
      
      // Reset progress after a short delay
      setTimeout(() => setProgress(0), 500);
    }
  }, [courseId]);

  useEffect(() => {
    fetchGradebookData();
  }, [fetchGradebookData]);

  // Filter and sort students
  const filteredStudents = useMemo(() => {
    let result = [...(gradebookData.students || [])];
    
    // Apply search filter
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      result = result.filter(student => 
        student.name.toLowerCase().includes(searchTerm) || 
        student.email.toLowerCase().includes(searchTerm)
      );
    }
    
    // Apply category filter
    if (filters.category !== 'all') {
      // Assuming students have a category field
      result = result.filter(student => student.category === filters.category);
    }
    
    // Apply sorting
    if (sortConfig.key) {
      result.sort((a, b) => {
        if (a[sortConfig.key] < b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (a[sortConfig.key] > b[sortConfig.key]) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    
    return result;
  }, [gradebookData.students, filters, sortConfig]);

  // Handle grade update
  const handleGradeUpdate = async (e) => {
    e.preventDefault();
    if (!editingGrade) return;
    
    try {
      setLoadingStates(prev => ({ ...prev, updatingGrades: true }));
      
      await updateGrade(editingGrade.submissionId, {
        score: parseFloat(gradeForm.score),
        feedback: gradeForm.feedback,
        status: 'graded'
      });
      
      toast.success('Grade updated successfully');
      setShowGradeModal(false);
      
      // Refresh data without showing loading state
      await fetchGradebookData(true);
      
    } catch (error) {
      console.error('Error updating grade:', error);
      
      toast.error(
        <div>
          <p className="font-medium">Failed to update grade</p>
          <p className="text-sm">{error.response?.data?.message || error.message}</p>
        </div>,
        { autoClose: 5000 }
      );
      
      // Re-throw to be caught by error boundary
      throw error;
      
    } finally {
      setLoadingStates(prev => ({ ...prev, updatingGrades: false }));
    }
  };

  // Handle batch grade update
  const handleBatchUpdate = async (updates) => {
    try {
      setLoadingStates(prev => ({ ...prev, updatingGrades: true }));
      
      const result = await batchUpdateGrades(updates);
      
      if (result.success) {
        toast.success(`Successfully updated ${result.updatedCount} grades`);
        
        // Refresh data without showing loading state
        await fetchGradebookData(true);
        
        // Show warning if some updates failed
        if (result.failedUpdates && result.failedUpdates.length > 0) {
          const failedCount = result.failedUpdates.length;
          toast.warning(
            <div>
              <p className="font-medium">Partial success</p>
              <p className="text-sm">
                {failedCount} grade{failedCount > 1 ? 's' : ''} failed to update
              </p>
            </div>,
            { autoClose: 7000 }
          );
        }
      } else {
        throw new Error(result.message || 'Failed to update grades');
      }
      
    } catch (error) {
      console.error('Error in batch update:', error);
      
      toast.error(
        <div>
          <p className="font-medium">Failed to update grades</p>
          <p className="text-sm">{error.response?.data?.message || error.message}</p>
        </div>,
        { autoClose: 7000 }
      );
      
      // Re-throw to be caught by error boundary
      throw error;
      
    } finally {
      setLoadingStates(prev => ({ ...prev, updatingGrades: false }));
    }
  };

  // Handle export
  const handleExport = async (format = 'csv') => {
    try {
      setLoadingStates(prev => ({ ...prev, exporting: true }));
      
      // Show progress for export
      setProgress(30);
      
      const result = await exportGrades(courseId, format);
      
      if (result.success) {
        setProgress(100);
        toast.success(`Grades exported successfully as ${format.toUpperCase()}`);
      } else {
        throw new Error(result.message || 'Export failed');
      }
      
    } catch (error) {
      console.error('Error exporting grades:', error);
      
      toast.error(
        <div>
          <p className="font-medium">Export failed</p>
          <p className="text-sm">{error.response?.data?.message || error.message}</p>
        </div>,
        { autoClose: 5000 }
      );
      
      // Re-throw to be caught by error boundary
      throw error;
      
    } finally {
      setLoadingStates(prev => ({ ...prev, exporting: false }));
      
      // Reset progress after a short delay
      setTimeout(() => setProgress(0), 500);
    }
  };

  // Open grade editor
  const openGradeEditor = (studentId, assignmentId) => {
    const submission = Object.values(gradebookData.grades).find(
      g => g.studentId === studentId && g.assignmentId === assignmentId
    );
    
    if (submission) {
      setEditingGrade(submission);
      setGradeForm({
        score: submission.score || '',
        feedback: submission.feedback || ''
      });
      setShowGradeModal(true);
    }
  };

  // Render sort icon
  const renderSortIcon = (key) => {
    if (sortConfig.key !== key) return <FaSort className="ml-1 opacity-30" />;
    return sortConfig.direction === 'asc' 
      ? <FaSortUp className="ml-1" /> 
      : <FaSortDown className="ml-1" />;
  };

  // Handle sort
  const requestSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  // Show error state if there's an error
  if (error && !loadingStates.refreshing) {
    return (
      <ErrorState 
        message={error.message} 
        onRetry={() => fetchGradebookData(true)} 
      />
    );
  }

  // Show loading skeleton if initial load
  if (loadingStates.fetchingData && !loadingStates.refreshing) {
    return <GradebookSkeleton />;
  }

  const isProcessing = loadingStates.exporting || loadingStates.updatingGrades;

  return (
    <ErrorBoundary>
      <div className="container mx-auto p-4 relative">
        {/* Global Loading Overlay */}
        {isProcessing && (
          <div className="fixed inset-0 bg-black bg-opacity-20 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-lg shadow-xl max-w-md w-full">
              <div className="flex items-center space-x-4">
                <Spinner size="xl" />
                <div>
                  <p className="font-medium text-gray-900">
                    {loadingStates.exporting ? 'Exporting...' : 
                     loadingStates.updatingGrades ? 'Saving changes...' : 'Loading...'}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    Please wait while we process your request
                  </p>
                </div>
              </div>
              {progress > 0 && progress < 100 && (
                <div className="mt-4">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>Progress</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress progress={progress} color="blue" />
                </div>
              )}
            </div>
          </div>
        )}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Gradebook</h1>
          <p className="text-gray-600">Manage and track student grades</p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <Button 
            color="gray" 
            onClick={() => handleExport('csv')}
            disabled={exporting}
          >
            {exporting ? (
              <>
                <Spinner size="sm" className="mr-2" />
                Exporting...
              </>
            ) : (
              <>
                <FaFileExport className="mr-2" />
                Export CSV
              </>
            )}
          </Button>
          
          <Button 
            color="blue"
            onClick={() => setActiveTab(prev => prev === 'grades' ? 'statistics' : 'grades')}
          >
            {activeTab === 'grades' ? (
              <>
                <FaChartLine className="mr-2" />
                View Statistics
              </>
            ) : (
              <>
                <FaClipboardCheck className="mr-2" />
                View Grades
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <Table hoverable>
          <Table.Head>
            <Table.HeadCell>
              <div className="flex items-center">
                Student
                {renderSortIcon('name')}
              </div>
            </Table.HeadCell>
            {gradebookData.assignments?.map(assignment => (
              <Table.HeadCell key={assignment.id}>
                {assignment.title}
              </Table.HeadCell>
            ))}
            <Table.HeadCell>Average</Table.HeadCell>
          </Table.Head>
          <Table.Body>
            {filteredStudents.map(student => {
              const studentGrades = Object.values(gradebookData.grades || {}).filter(
                g => g.studentId === student.id
              );
              const average = studentGrades.length > 0
                ? Math.round(
                    studentGrades.reduce((sum, g) => sum + (g.score || 0), 0) / 
                    studentGrades.length
                  )
                : 0;
              
              return (
                <Table.Row key={student.id}>
                  <Table.Cell className="whitespace-nowrap">
                    {student.name}
                  </Table.Cell>
                  {gradebookData.assignments?.map(assignment => {
                    const grade = Object.values(gradebookData.grades || {}).find(
                      g => g.studentId === student.id && g.assignmentId === assignment.id
                    );
                    return (
                      <Table.Cell 
                        key={`${student.id}-${assignment.id}`}
                        onClick={() => openGradeEditor(student.id, assignment.id)}
                        className="cursor-pointer hover:bg-gray-100"
                      >
                        {grade ? `${grade.score}/${assignment.maxScore}` : '-'}
                      </Table.Cell>
                    );
                  })}
                  <Table.Cell className="font-medium">{average}%</Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table>
      </div>
      </ErrorBoundary>
    </div>
  );
};

export default GradebookView;