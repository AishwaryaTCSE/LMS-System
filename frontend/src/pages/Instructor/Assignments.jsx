// src/pages/Instructor/Assignments.jsx
import React, { useState, useEffect, useMemo } from 'react';
import {
  Box, Button, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, IconButton, Typography,
  CircularProgress, Alert, Snackbar, Chip, Menu, MenuItem,
  TablePagination, TableSortLabel, Tooltip, Checkbox,
  FormControl, InputLabel, Select, TextField, Grid,
  Dialog, DialogTitle, DialogContent, DialogActions,
  DialogContentText, Divider, useTheme
} from '@mui/material';
import { visuallyHidden } from '@mui/utils';
import { 
  Add as AddIcon, 
  Edit as EditIcon, 
  Delete as DeleteIcon,
  MoreVert as MoreVertIcon,
  Search as SearchIcon,
  Visibility as VisibilityIcon,
  FileCopy as FileCopyIcon,
  CloudDownload as CloudDownloadIcon,
  Publish as PublishIcon,
  Unpublished as UnpublishedIcon
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { format, parseISO, isBefore, isAfter } from 'date-fns';
// TODO: Replace with your API service
// import { getAssignments, updateAssignment, deleteAssignment } from '../../services/assignmentService';

// Table columns configuration
const columns = [
  { id: 'select', label: '', width: 50, sortable: false },
  { id: 'title', label: 'Title', minWidth: 200, sortable: true },
  { id: 'course', label: 'Course', minWidth: 150, sortable: true },
  { id: 'dueDate', label: 'Due Date', minWidth: 150, sortable: true },
  { id: 'status', label: 'Status', minWidth: 100, sortable: true },
  { id: 'submissions', label: 'Submissions', minWidth: 120, sortable: true },
  { id: 'actions', label: 'Actions', minWidth: 150, sortable: false, align: 'right' },
];

// Status options for filtering
const statusOptions = [
  { value: 'all', label: 'All Status' },
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
  { value: 'active', label: 'Active' },
  { value: 'expired', label: 'Expired' },
];

export default function Assignments() {
  const navigate = useNavigate();
  const theme = useTheme(); // Theme import was implicitly available, making it explicit here for use in styling
  // State management
  const [assignments, setAssignments] = useState([
      // Mock data for demonstration until API is connected
      { _id: '1', title: 'Course Project 1', course: { _id: 'c1', name: 'CS 501: Algorithms' }, dueDate: '2025-11-20T23:59:00Z', isPublished: true, submissions: [{_id: 's1'}, {_id: 's2'}], enrolledStudents: 15 },
      { _id: '2', title: 'Homework 3: Data Structures', course: { _id: 'c2', name: 'CS 305: OOP' }, dueDate: '2025-10-10T18:00:00Z', isPublished: true, submissions: [{_id: 's3'}], enrolledStudents: 12 },
      { _id: '3', title: 'Final Essay Draft', course: { _id: 'c1', name: 'CS 501: Algorithms' }, dueDate: '2026-01-05T23:59:00Z', isPublished: false, submissions: [], enrolledStudents: 15 },
      { _id: '4', title: 'Midterm Review Quiz', course: { _id: 'c2', name: 'CS 305: OOP' }, dueDate: '2025-11-01T10:00:00Z', isPublished: true, submissions: [{_id: 's4'}, {_id: 's5'}, {_id: 's6'}, {_id: 's7'}], enrolledStudents: 12 },
  ]);
  const [filteredAssignments, setFilteredAssignments] = useState([]);
  const [loading, setLoading] = useState(false); // Set to false for mock data
  const [snackbar, setSnackbar] = useState({ 
    open: false, 
    message: '', 
    severity: 'success' 
  });
  
  // Table state
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('dueDate');
  
  // Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [courseFilter, setCourseFilter] = useState('all');
  const [dateRange, setDateRange] = useState({
    start: null,
    end: null,
  });
  
  // Combined filters object for the effect dependency
  const filters = useMemo(() => ({
    status: statusFilter,
    course: courseFilter,
    dateRange
  }), [statusFilter, courseFilter, dateRange]);
  
  // Selection state
  const [selected, setSelected] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  
  // Menu state
  const [anchorEl, setAnchorEl] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  
  // Error state
  // const [error, setError] = useState(null); // Not used in provided incomplete code
  
  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [assignmentToDelete, setAssignmentToDelete] = useState(null);
  const [bulkActionDialog, setBulkActionDialog] = useState({
    open: false,
    action: '',
    title: '',
    content: '',
    confirmText: '',
  });
  
  // Get unique courses for filter
  const courses = useMemo(() => {
    const courseSet = new Set();
    assignments.forEach(assignment => {
      if (assignment.course?.name) {
        courseSet.add(JSON.stringify({ 
          id: assignment.course._id, 
          name: assignment.course.name 
        }));
      }
    });
    return Array.from(courseSet).map(course => JSON.parse(course));
  }, [assignments]);

  // Initial data fetch (kept commented out as per prompt)
  useEffect(() => {
    const fetchAssignments = async () => {
      try {
        setLoading(true);
        // TODO: Replace with your API call
        // const response = await getAssignments();
        // setAssignments(response.data);
        // setFilteredAssignments(response.data);
        
        // Timeout to simulate API loading with mock data
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Mock data initialization (already done in useState, just refreshing filter logic)
        applyFilters(assignments, searchTerm, statusFilter, courseFilter, dateRange, 'desc', 'dueDate');

      } catch (error) {
        console.error('Error fetching assignments:', error);
        setSnackbar({
          open: true,
          message: 'Failed to load assignments',
          severity: 'error'
        });
      } finally {
        setLoading(false);
      }
    };

    if (assignments.length > 0) {
        // Initial filter application when component mounts with data
        applyFilters(assignments, searchTerm, statusFilter, courseFilter, dateRange, 'desc', 'dueDate');
    }
    
    // fetchAssignments(); // Uncomment this line and connect API later
  }, []);

  // Apply filters to assignments
  useEffect(() => {
    applyFilters(assignments, searchTerm, statusFilter, courseFilter, dateRange, order, orderBy);
  }, [assignments, searchTerm, statusFilter, courseFilter, dateRange, order, orderBy]); // Re-apply filters when assignments or filter criteria change

  const applyFilters = (data, search, status, course, dateRange, sortOrder, sortBy) => {
    let result = [...data];
    
    // Apply search term filter
    if (search) {
      const searchLower = search.toLowerCase();
      result = result.filter(assignment => 
        assignment.title.toLowerCase().includes(searchLower) ||
        (assignment.description && assignment.description.toLowerCase().includes(searchLower)) ||
        (assignment.course?.name && assignment.course.name.toLowerCase().includes(searchLower))
      );
    }
    
    // Apply status filter
    if (status !== 'all') {
      result = result.filter(assignment => {
        const now = new Date();
        const dueDate = assignment.dueDate ? new Date(assignment.dueDate) : null;
        
        switch (status) {
          case 'draft':
            return !assignment.isPublished;
          case 'published':
          case 'active': // Assuming 'published' and 'active' are the same for assignments that haven't expired
            return assignment.isPublished && (dueDate ? isAfter(dueDate, now) : true);
          case 'expired':
            return dueDate && isBefore(dueDate, now);
          default:
            return true;
        }
      });
    }
    
    // Apply course filter
    if (course && course !== 'all') {
      result = result.filter(assignment => {
        return assignment.course && assignment.course._id === course;
      });
    }
    
    // Apply date range filter (on dueDate)
    if (dateRange.start) {
      const start = new Date(dateRange.start);
      start.setHours(0, 0, 0, 0);
      result = result.filter(assignment => 
        assignment.dueDate && isAfter(new Date(assignment.dueDate), start)
      );
    }
    
    if (dateRange.end) {
      const end = new Date(dateRange.end);
      end.setHours(23, 59, 59, 999);
      result = result.filter(assignment => 
        assignment.dueDate && isBefore(new Date(assignment.dueDate), end)
      );
    }
    
    // Sort the results
    result = stableSort(result, getComparator(sortOrder, sortBy));
    
    setFilteredAssignments(result);
    setPage(0); // Reset to first page when filters change
  };
  
  // Stable sort function
  function stableSort(array, comparator) {
    const stabilizedThis = array.map((el, index) => [el, index]);
    stabilizedThis.sort((a, b) => {
      const order = comparator(a[0], b[0]);
      if (order !== 0) return order;
      return a[1] - b[1];
    });
    return stabilizedThis.map(el => el[0]);
  }
  
  // Comparator function for sorting
  function getComparator(order, orderBy) {
    return order === 'desc'
      ? (a, b) => descendingComparator(a, b, orderBy)
      : (a, b) => -descendingComparator(a, b, orderBy);
  }
  
  function descendingComparator(a, b, orderBy) {
    let aValue = a[orderBy];
    let bValue = b[orderBy];

    // Handle nested properties for sorting
    if (orderBy === 'course') {
        aValue = a.course?.name || '';
        bValue = b.course?.name || '';
    } else if (orderBy === 'submissions') {
        aValue = a.submissions?.length || 0;
        bValue = b.submissions?.length || 0;
    }

    if (bValue < aValue) {
      return -1;
    }
    if (bValue > aValue) {
      return 1;
    }
    return 0;
  }

  // Handle sort request
  const handleRequestSort = (property) => {
    if (!columns.find(col => col.id === property)?.sortable) return;
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  // Handle filter changes
  const handleSearchChange = (event) => {
    setSearchTerm(event.target.value);
    // Reset to first page when search changes
    setPage(0);
  };

  const handleStatusFilterChange = (event) => {
    setStatusFilter(event.target.value);
    setPage(0); // Reset to first page when status filter changes
  };

  const handleCourseFilterChange = (event) => {
    setCourseFilter(event.target.value);
    setPage(0); // Reset to first page when course filter changes
  };

  const handleDateRangeChange = (type) => (value) => {
    const newDateRange = { ...dateRange, [type]: value };
    setDateRange(newDateRange);
    // Filter applied via useEffect dependency
  };


  const handleClick = (event, id) => {
    const selectedIndex = selected.indexOf(id);
    let newSelected = [];

    if (selectedIndex === -1) {
      newSelected = newSelected.concat(selected, id);
    } else if (selectedIndex === 0) {
      newSelected = newSelected.concat(selected.slice(1));
    } else if (selectedIndex === selected.length - 1) {
      newSelected = newSelected.concat(selected.slice(0, -1));
    } else if (selectedIndex > 0) {
      newSelected = newSelected.concat(
        selected.slice(0, selectedIndex),
        selected.slice(selectedIndex + 1),
      );
    }

    setSelected(newSelected);
  };
  
  const handleSelectAllClick = (event) => {
    if (event.target.checked) {
      const newSelecteds = filteredAssignments.map((n) => n._id);
      setSelected(newSelecteds);
      return;
    }
    setSelected([]);
  };

  const isSelected = (id) => selected.indexOf(id) !== -1;

  // Handle page change
  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // Handle menu actions
  const handleMenuOpen = (event, assignment) => {
    setAnchorEl(event.currentTarget);
    setSelectedAssignment(assignment);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setSelectedAssignment(null);
  };

  // Handle bulk actions
  const handleBulkAction = (action) => {
    if (!selected.length) return;
    
    switch (action) {
      case 'publish':
        setBulkActionDialog({
          open: true,
          action: 'publish',
          title: 'Publish Selected Assignments',
          content: 'Are you sure you want to publish the selected assignments?',
          confirmText: 'Publish',
        });
        break;
      case 'unpublish':
        setBulkActionDialog({
          open: true,
          action: 'unpublish',
          title: 'Unpublish Selected Assignments',
          content: 'Are you sure you want to unpublish the selected assignments? This will make them unavailable to students.',
          confirmText: 'Unpublish',
        });
        break;
      case 'delete':
        setBulkActionDialog({
          open: true,
          action: 'delete',
          title: 'Delete Selected Assignments',
          content: 'Are you sure you want to delete the selected assignments? This action cannot be undone.',
          confirmText: 'Delete',
        });
        break;
      case 'duplicate':
        handleDuplicateAssignments(selected);
        break;
      case 'export':
        handleExportAssignments(selected);
        break;
      default:
        break;
    }
  };

  // Handle bulk action confirmation
  const handleBulkActionConfirm = async () => {
    if (!selected.length) return;
    
    try {
      setLoading(true);
      const action = bulkActionDialog.action;
      
      switch (action) {
        case 'publish':
          // Mock API call simulation
          // TODO: Replace with your API call
          await new Promise(resolve => setTimeout(resolve, 500)); 
          setAssignments(prev => prev.map(a => 
            selected.includes(a._id) ? { ...a, isPublished: true } : a
          ));
          setSnackbar({
            open: true,
            message: 'Selected assignments have been published successfully.',
            severity: 'success'
          });
          break;
          
        case 'unpublish':
          // Mock API call simulation
          // TODO: Replace with your API call
          await new Promise(resolve => setTimeout(resolve, 500));
          setAssignments(prev => prev.map(a => 
            selected.includes(a._id) ? { ...a, isPublished: false } : a
          ));
          setSnackbar({
            open: true,
            message: 'Selected assignments have been unpublished.',
            severity: 'success'
          });
          break;
          
        case 'delete':
          // Mock API call simulation
          // TODO: Replace with your API call
          await new Promise(resolve => setTimeout(resolve, 500));
          setAssignments(prev => prev.filter(a => !selected.includes(a._id)));
          setSnackbar({
            open: true,
            message: 'Selected assignments have been deleted.',
            severity: 'success'
          });
          break;
        default:
            break;
      }
      
      // Clear selection after action
      setSelected([]);
    } catch (error) {
      console.error(`Error performing ${bulkActionDialog.action} action:`, error);
      setSnackbar({
        open: true,
        message: `Failed to ${bulkActionDialog.action} assignments. Please try again.`,
        severity: 'error'
      });
    } finally {
      setLoading(false);
      setBulkActionDialog({ ...bulkActionDialog, open: false });
    }
  };


  // Handle publish/unpublish assignment
  const handleTogglePublish = async (id, currentStatus) => {
    try {
      setLoading(true);
      const publish = !currentStatus;
      
      // TODO: Replace with your API call
      // await updateAssignment(id, { isPublished: publish });
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Update local state
      setAssignments(prev => 
        prev.map(a => 
          a._id === id ? { ...a, isPublished: publish } : a
        )
      );
      
      setSnackbar({
        open: true,
        message: `Assignment ${publish ? 'published' : 'unpublished'} successfully`,
        severity: 'success'
      });
    } catch (error) {
      console.error(`Error ${publish ? 'publishing' : 'unpublishing'} assignment:`, error);
      setSnackbar({
        open: true,
        message: `Failed to ${publish ? 'publish' : 'unpublish'} assignment`,
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle duplicate assignments
  const handleDuplicateAssignments = async (ids) => {
    try {
      setLoading(true);
      
      // Mock API call simulation
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const duplicated = assignments.filter(a => ids.includes(a._id)).map(a => ({
          ...a,
          _id: `dup-${Math.random().toString(36).substring(7)}`, // Generate new ID
          title: `Copy of ${a.title}`,
          isPublished: false,
          submissions: [],
          enrolledStudents: a.enrolledStudents || 0
      }));
      
      // Update local state with new assignments
      setAssignments(prev => [...duplicated, ...prev]);
      setSelected([]); // Clear selection if done in bulk
      
      setSnackbar({
        open: true,
        message: `${ids.length} assignment(s) duplicated successfully.`,
        severity: 'success'
      });
      
    } catch (error) {
      console.error('Error duplicating assignments:', error);
      setSnackbar({
        open: true,
        message: 'Failed to duplicate assignments. Please try again.',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  // Handle export assignments
  const handleExportAssignments = (ids) => {
    try {
      setLoading(true);
      const data = assignments.filter(a => ids.includes(a._id));
      const dataStr = JSON.stringify(data, null, 2);
      const dataUri = `data:application/json;charset=utf-8,${encodeURIComponent(dataStr)}`;
      
      const exportFileDefaultName = `assignments-${new Date().toISOString().split('T')[0]}.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      document.body.appendChild(linkElement); // Required for Firefox
      linkElement.click();
      document.body.removeChild(linkElement); // Clean up
      
      setSnackbar({
        open: true,
        message: `Exported ${ids.length} assignments successfully.`,
        severity: 'success'
      });
      
    } catch (error) {
      console.error('Error exporting assignments:', error);
      setSnackbar({
        open: true,
        message: 'Failed to export assignments. Please try again.',
        severity: 'error'
      });
    } finally {
        setLoading(false);
    }
  };

  // Handle delete confirmation
  const handleDeleteClick = (assignment) => {
    setAssignmentToDelete(assignment);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!assignmentToDelete) return;
    
    try {
      setLoading(true);
      // TODO: Replace with your API call
      // await deleteAssignment(assignmentToDelete._id);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Update local state
      setAssignments(prev => prev.filter(a => a._id !== assignmentToDelete._id));
      setFilteredAssignments(prev => prev.filter(a => a._id !== assignmentToDelete._id));
      
      setSnackbar({
        open: true,
        message: 'Assignment deleted successfully.',
        severity: 'success'
      });
      
      setDeleteDialogOpen(false);
      setAssignmentToDelete(null);
    } catch (error) {
      console.error('Error deleting assignment:', error);
      setSnackbar({
        open: true,
        message: 'Failed to delete assignment. Please try again.',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    try {
      return format(parseISO(dateString), 'MMM dd, yyyy hh:mm a');
    } catch (err) {
      return dateString;
    }
  };

  // Get status badge for an assignment
  const getStatusBadge = (assignment) => {
    const now = new Date();
    const dueDate = assignment.dueDate ? new Date(assignment.dueDate) : null;
    
    if (!assignment.isPublished) {
      return <Chip label="Draft" size="small" color="default" variant="outlined" />;
    }
    
    if (dueDate && isBefore(dueDate, now)) {
      return <Chip label="Expired" size="small" color="error" />;
    }
    
    return <Chip label="Published" size="small" color="success" />;
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };
  
  // Calculate pagination
  const emptyRows = 
    page > 0 ? Math.max(0, (1 + page) * rowsPerPage - filteredAssignments.length) : 0;
    
  const visibleRows = useMemo(
    () =>
      filteredAssignments.slice(
        page * rowsPerPage,
        page * rowsPerPage + rowsPerPage,
      ),
    [filteredAssignments, page, rowsPerPage],
  );
  
  
  // Calculate submission status
  const getSubmissionStatus = (assignment) => {
    const total = assignment.enrolledStudents || 0;
    const submitted = assignment.submissions?.length || 0;
    return `${submitted}/${total}`;
  };

  // Loading state overlay for initial load
  if (loading && assignments.length === 0) {
    return (
      <Box 
        display="flex" 
        justifyContent="center" 
        alignItems="center" 
        minHeight="60vh"
        flexDirection="column"
        gap={2}
      >
        <CircularProgress size={60} thickness={4} />
        <Typography variant="body1" color="textSecondary">
          Loading assignments...
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      {/* Header Section */}
      <Box sx={{ mb: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h4" component="h1">Assignments</Typography>
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/instructor/assignments/create')}
            disabled={loading}
          >
            New Assignment
          </Button>
        </Box>
        
        {/* Filters Section */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                variant="outlined"
                size="small"
                placeholder="Search assignments..."
                value={searchTerm}
                onChange={handleSearchChange}
                InputProps={{
                  startAdornment: <SearchIcon color="action" sx={{ mr: 1 }} />,
                }}
                disabled={loading}
              />
            </Grid>
            <Grid item xs={12} sm={6} md={2}>
              <FormControl fullWidth variant="outlined" size="small">
                <InputLabel>Status</InputLabel>
                <Select
                  value={statusFilter}
                  onChange={handleStatusFilterChange}
                  label="Status"
                  disabled={loading}
                >
                  {statusOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <FormControl fullWidth variant="outlined" size="small">
                <InputLabel id="course-filter-label">Course</InputLabel>
                <Select
                  labelId="course-filter-label"
                  id="course-filter"
                  value={courseFilter}
                  onChange={handleCourseFilterChange}
                  label="Course"
                  disabled={loading || courses.length === 0}
                  displayEmpty
                  renderValue={(selected) => {
                    if (selected === 'all' || !selected) return 'All Courses';
                    const selectedCourse = courses.find(c => c.id === selected);
                    return selectedCourse ? selectedCourse.name : 'All Courses';
                  }}
                >
                  <MenuItem value="all">
                    <em>All Courses</em>
                  </MenuItem>
                  {courses.map((course) => (
                    <MenuItem key={course.id} value={course.id}>
                      {course.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              <Box display="flex" gap={1}>
                <TextField
                  label="From (Due Date)"
                  type="date"
                  value={dateRange.start ? format(dateRange.start, 'yyyy-MM-dd') : ''}
                  onChange={(e) => handleDateRangeChange('start')(e.target.value ? parseISO(e.target.value) : null)}
                  InputLabelProps={{ shrink: true }}
                  size="small"
                  fullWidth
                  variant="outlined"
                  disabled={loading}
                />
                <TextField
                  label="To (Due Date)"
                  type="date"
                  value={dateRange.end ? format(dateRange.end, 'yyyy-MM-dd') : ''}
                  onChange={(e) => handleDateRangeChange('end')(e.target.value ? parseISO(e.target.value) : null)}
                  InputLabelProps={{ shrink: true }}
                  size="small"
                  fullWidth
                  variant="outlined"
                  disabled={loading}
                />
              </Box>
            </Grid>
          </Grid>
        </Paper>
      </Box>

      {/* Bulk Actions Toolbar */}
      {selected.length > 0 && (
        <Paper sx={{ p: 1, mb: 2, display: 'flex', alignItems: 'center' }}>
          <Typography color="text.secondary" sx={{ mr: 2 }}>
            **{selected.length}** selected
          </Typography>
          <Button
            size="small"
            startIcon={<PublishIcon />}
            onClick={() => handleBulkAction('publish')}
            disabled={loading}
          >
            Publish
          </Button>
          <Button
            size="small"
            startIcon={<UnpublishedIcon />}
            onClick={() => handleBulkAction('unpublish')}
            disabled={loading}
            sx={{ ml: 1 }}
          >
            Unpublish
          </Button>
          <Button
            size="small"
            startIcon={<FileCopyIcon />}
            onClick={() => handleBulkAction('duplicate')}
            disabled={loading}
            sx={{ ml: 1 }}
          >
            Duplicate
          </Button>
          <Button
            size="small"
            startIcon={<CloudDownloadIcon />}
            onClick={() => handleBulkAction('export')}
            disabled={loading}
            sx={{ ml: 1 }}
          >
            Export
          </Button>
          <Button
            size="small"
            color="error"
            startIcon={<DeleteIcon />}
            onClick={() => handleBulkAction('delete')}
            disabled={loading}
            sx={{ ml: 'auto' }}
          >
            Delete
          </Button>
        </Paper>
      )}

      {/* Assignments Table */}
      <Paper sx={{ width: '100%', overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 'calc(100vh - 300px)' }}>
          <Table stickyHeader aria-label="assignments table">
            <TableHead>
              <TableRow>
                {columns.map((column) => (
                  <TableCell
                    key={column.id}
                    align={column.align || 'left'}
                    style={{ minWidth: column.minWidth }}
                    sortDirection={orderBy === column.id ? order : false}
                  >
                    {column.sortable ? (
                      <TableSortLabel
                        active={orderBy === column.id}
                        direction={orderBy === column.id ? order : 'asc'}
                        onClick={() => handleRequestSort(column.id)}
                      >
                        {column.label}
                        {orderBy === column.id ? (
                          <Box component="span" sx={visuallyHidden}>
                            {order === 'desc' ? 'sorted descending' : 'sorted ascending'}
                          </Box>
                        ) : null}
                      </TableSortLabel>
                    ) : (
                        column.id === 'select' ? (
                            <Checkbox
                                color="primary"
                                indeterminate={selected.length > 0 && selected.length < filteredAssignments.length}
                                checked={filteredAssignments.length > 0 && selected.length === filteredAssignments.length}
                                onChange={handleSelectAllClick}
                                disabled={loading || filteredAssignments.length === 0}
                            />
                        ) : column.label
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleRows.length > 0 ? (
                visibleRows.map((assignment) => {
                  const isItemSelected = isSelected(assignment._id);
                  const labelId = `enhanced-table-checkbox-${assignment._id}`;
                  
                  return (
                    <TableRow
                      hover
                      role="checkbox"
                      aria-checked={isItemSelected}
                      tabIndex={-1}
                      key={assignment._id}
                      selected={isItemSelected}
                      sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                    >
                      {/* Selection Checkbox */}
                      <TableCell padding="checkbox">
                        <Checkbox
                          color="primary"
                          checked={isItemSelected}
                          onClick={(event) => handleClick(event, assignment._id)}
                          inputProps={{
                            'aria-labelledby': labelId,
                          }}
                          disabled={loading}
                        />
                      </TableCell>
                      
                      {/* Title */}
                      <TableCell component="th" id={labelId} scope="row" padding="none">
                        <Box sx={{ display: 'flex', flexDirection: 'column' }}>
                          <Typography 
                            variant="body1" 
                            fontWeight="medium" 
                            color="primary"
                            sx={{ cursor: 'pointer' }}
                            onClick={() => navigate(`/instructor/assignments/edit/${assignment._id}`)}
                          >
                            {assignment.title}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            ID: {assignment._id}
                          </Typography>
                        </Box>
                      </TableCell>
                      
                      {/* Course */}
                      <TableCell>{assignment.course?.name || 'N/A'}</TableCell>
                      
                      {/* Due Date */}
                      <TableCell>{formatDate(assignment.dueDate)}</TableCell>
                      
                      {/* Status */}
                      <TableCell>{getStatusBadge(assignment)}</TableCell>
                      
                      {/* Submissions */}
                      <TableCell>
                        <Tooltip title="View Submissions">
                          <Button 
                            variant="text" 
                            size="small"
                            onClick={() => navigate(`/instructor/assignments/${assignment._id}/submissions`)}
                          >
                            {getSubmissionStatus(assignment)}
                          </Button>
                        </Tooltip>
                      </TableCell>
                      
                      {/* Actions */}
                      <TableCell align="right">
                        <Tooltip title="More Actions">
                          <IconButton
                            aria-label="more"
                            aria-controls={`assignment-menu-${assignment._id}`}
                            aria-haspopup="true"
                            onClick={(event) => handleMenuOpen(event, assignment)}
                            size="small"
                            disabled={loading}
                          >
                            <MoreVertIcon />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} align="center">
                    <Box sx={{ py: 3 }}>
                      <Typography variant="h6" color="text.secondary">
                        No assignments found
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Try adjusting your search or filters.
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
              {emptyRows > 0 && (
                <TableRow style={{ height: (49 * emptyRows) }}>
                  <TableCell colSpan={columns.length} />
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        
        {/* Table Pagination */}
        <TablePagination
          rowsPerPageOptions={[5, 10, 25, 50]}
          component="div"
          count={filteredAssignments.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          disabled={loading}
        />
      </Paper>
      
      {/* Assignment Actions Menu (Single Row) */}
      <Menu
        id={`assignment-menu-${selectedAssignment?._id}`}
        anchorEl={anchorEl}
        keepMounted
        open={Boolean(anchorEl)}
        onClose={handleMenuClose}
      >
        <MenuItem 
          onClick={() => {
            handleMenuClose();
            navigate(`/instructor/assignments/${selectedAssignment._id}/submissions`);
          }}
          disabled={loading}
        >
          <VisibilityIcon sx={{ mr: 1 }} /> View Submissions
        </MenuItem>
        <MenuItem 
          onClick={() => {
            handleMenuClose();
            navigate(`/instructor/assignments/edit/${selectedAssignment._id}`);
          }}
          disabled={loading}
        >
          <EditIcon sx={{ mr: 1 }} /> Edit Assignment
        </MenuItem>
        <Divider />
        <MenuItem 
          onClick={() => {
            handleMenuClose();
            handleTogglePublish(selectedAssignment._id, selectedAssignment.isPublished);
          }}
          disabled={loading}
        >
          {selectedAssignment?.isPublished ? (
            <>
              <UnpublishedIcon sx={{ mr: 1 }} /> Unpublish
            </>
          ) : (
            <>
              <PublishIcon sx={{ mr: 1 }} /> Publish
            </>
          )}
        </MenuItem>
        <MenuItem 
          onClick={() => {
            handleMenuClose();
            handleDuplicateAssignments([selectedAssignment._id]);
          }}
          disabled={loading}
        >
          <FileCopyIcon sx={{ mr: 1 }} /> Duplicate
        </MenuItem>
        <Divider />
        <MenuItem 
          onClick={() => {
            handleMenuClose();
            handleDeleteClick(selectedAssignment);
          }}
          disabled={loading}
          sx={{ color: theme.palette.error.main }}
        >
          <DeleteIcon sx={{ mr: 1 }} /> Delete
        </MenuItem>
      </Menu>
      
      {/* Single Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
      >
        <DialogTitle id="delete-dialog-title">
          Delete Assignment: **{assignmentToDelete?.title}**?
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="delete-dialog-description">
            Are you sure you want to delete this assignment? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} color="primary" disabled={loading}>
            Cancel
          </Button>
          <Button 
            onClick={handleDelete} 
            color="error" 
            variant="contained" 
            autoFocus
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} color="inherit" /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Bulk Action Confirmation Dialog */}
      <Dialog
        open={bulkActionDialog.open}
        onClose={() => setBulkActionDialog({ ...bulkActionDialog, open: false })}
        aria-labelledby="bulk-action-dialog-title"
        aria-describedby="bulk-action-dialog-description"
      >
        <DialogTitle id="bulk-action-dialog-title">
          {bulkActionDialog.title}
        </DialogTitle>
        <DialogContent>
          <DialogContentText id="bulk-action-dialog-description">
            {bulkActionDialog.content} ({selected.length} assignments).
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBulkActionDialog({ ...bulkActionDialog, open: false })} color="primary" disabled={loading}>
            Cancel
          </Button>
          <Button 
            onClick={handleBulkActionConfirm} 
            color={bulkActionDialog.action === 'delete' ? 'error' : 'primary'} 
            variant="contained" 
            autoFocus
            disabled={loading}
          >
            {loading ? <CircularProgress size={24} color="inherit" /> : bulkActionDialog.confirmText}
          </Button>
        </DialogActions>
      </Dialog>
      
      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity} 
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}