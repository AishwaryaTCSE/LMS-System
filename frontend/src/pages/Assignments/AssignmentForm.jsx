// frontend/src/pages/Assignments/AssignmentForm.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import { 
  Box, Button, TextField, Typography, Paper, 
  CircularProgress, Alert, FormControl, InputLabel, 
  Select, MenuItem, FormHelperText, Grid, Card, 
  CardContent, Chip, Divider, Tooltip, IconButton
} from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { 
  Add as AddIcon, 
  Delete as DeleteIcon,
  CloudUpload as CloudUploadIcon,
  Description as DescriptionIcon,
  Close as CloseIcon,
  Save as SaveIcon,
  ArrowBack as ArrowBackIcon
} from '@mui/icons-material';
import { styled } from '@mui/material/styles';
import { createAssignment, updateAssignment, getAssignmentById } from '../../api/assignmentApi';
import { getCourses } from '../../api/courseApi';

// Styled components
const VisuallyHiddenInput = styled('input')({
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  height: 1,
  overflow: 'hidden',
  position: 'absolute',
  bottom: 0,
  left: 0,
  whiteSpace: 'nowrap',
  width: 1,
});

const FilePreview = styled(Paper)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  padding: theme.spacing(1, 2),
  marginBottom: theme.spacing(1),
  backgroundColor: theme.palette.grey[100],
  '&:last-child': {
    marginBottom: 0,
  },
}));

const AssignmentForm = ({ mode = 'create' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { assignmentId } = useParams();
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [courses, setCourses] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);
  const [successMessage, setSuccessMessage] = useState('');
  
  // Get courseId from URL params if available
  const courseId = new URLSearchParams(location.search).get('courseId');

  // Fetch courses and assignment data
  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);
        
        // Fetch courses
        const coursesData = await getCourses();
        setCourses(Array.isArray(coursesData) ? coursesData : []);
        
        // If in edit mode, fetch assignment data
        if (mode === 'edit' && assignmentId) {
          const assignment = await getAssignmentById(assignmentId);
          
          // Set initial form values
          formik.setValues({
            title: assignment.title || '',
            description: assignment.description || '',
            instructions: assignment.instructions || '',
            dueDate: assignment.dueDate ? new Date(assignment.dueDate) : null,
            totalPoints: assignment.totalPoints || 100,
            course: assignment.course?._id || (courseId || ''),
            allowLateSubmissions: assignment.allowLateSubmissions || false,
            submissionType: assignment.submissionType || 'online', // online, offline, or both
            maxAttempts: assignment.maxAttempts || 1,
            gradingType: assignment.gradingType || 'points', // points, percentage, pass/fail
            rubric: assignment.rubric || null,
            isPublished: assignment.isPublished || false,
            files: [] // Will be used for new file uploads
          });
          
          // Set file previews if there are any existing files
          if (assignment.attachments?.length > 0) {
            setFilePreviews(assignment.attachments.map(file => ({
              id: file._id,
              name: file.filename,
              url: file.url,
              type: file.mimetype,
              size: file.size,
              isExisting: true
            })));
          }
        }
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load required data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [assignmentId, mode]);

  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      title: '',
      description: '',
      instructions: '',
      dueDate: null,
      totalPoints: 100,
      course: courseId || '',
      allowLateSubmissions: false,
      submissionType: 'online', // online, offline, or both
      maxAttempts: 1,
      gradingType: 'points', // points, percentage, pass/fail
      rubric: null,
      isPublished: false,
      files: []
    },
    validationSchema: Yup.object({
      title: Yup.string()
        .required('Title is required')
        .max(100, 'Title must be at most 100 characters'),
      description: Yup.string()
        .required('Description is required')
        .max(2000, 'Description is too long'),
      instructions: Yup.string()
        .max(10000, 'Instructions are too long'),
      dueDate: Yup.date()
        .required('Due date is required')
        .min(new Date(), 'Due date must be in the future'),
      totalPoints: Yup.number()
        .required('Total points is required')
        .min(1, 'Must be at least 1 point')
        .max(1000, 'Maximum points is 1000'),
      course: Yup.string().required('Course is required'),
      submissionType: Yup.string()
        .oneOf(['online', 'offline', 'both'], 'Invalid submission type')
        .required('Submission type is required'),
      maxAttempts: Yup.number()
        .min(1, 'Must be at least 1')
        .max(10, 'Maximum 10 attempts allowed'),
      gradingType: Yup.string()
        .oneOf(['points', 'percentage', 'pass_fail'], 'Invalid grading type')
        .required('Grading type is required'),
    }),
    onSubmit: async (values, { setSubmitting, setFieldError }) => {
      try {
        setIsSubmitting(true);
        setError('');
        setSuccessMessage('');
        
        // Create FormData for file uploads
        const formData = new FormData();
        
        // Append all form fields to FormData
        Object.entries(values).forEach(([key, value]) => {
          if (value === null || value === undefined) return;
          
          // Handle file uploads
          if (key === 'files' && Array.isArray(value)) {
            value.forEach(file => {
              if (file instanceof File) {
                formData.append('files', file);
              }
            });
          } 
          // Handle date fields
          else if (key === 'dueDate' && value) {
            formData.append(key, new Date(value).toISOString());
          }
          // Handle nested objects (like rubric)
          else if (typeof value === 'object' && value !== null) {
            formData.append(key, JSON.stringify(value));
          }
          // Handle all other fields
          else {
            formData.append(key, value);
          }
        });

        // Add removed files to track deletions
        filePreviews
          .filter(file => file.isRemoved && file.isExisting)
          .forEach(file => {
            formData.append('removedFiles', file.id);
          });

        let response;
        if (mode === 'edit' && assignmentId) {
          response = await updateAssignment(assignmentId, formData);
          setSuccessMessage('Assignment updated successfully!');
        } else {
          response = await createAssignment(formData);
          setSuccessMessage('Assignment created successfully!');
          
          // Reset form after successful creation if in create mode
          if (response.data?._id) {
            formik.resetForm();
            setFilePreviews([]);
            
            // If we should redirect after creation
            const shouldRedirect = window.confirm('Assignment created successfully! Would you like to create another assignment?');
            if (!shouldRedirect) {
              navigate('/instructor/assignments');
              return;
            }
          }
        }
        
        // Show success message
        if (response?.data?._id && mode === 'edit') {
          // Update the URL with the new assignment ID if this was a new assignment
          if (mode !== 'edit') {
            window.history.replaceState({}, '', `/instructor/assignments/${response.data._id}/edit`);
          }
          
          // Show success message
          setSnackbar({
            open: true,
            message: successMessage,
            severity: 'success',
          });
        }
        
      } catch (err) {
        console.error('Error saving assignment:', err);
        
        // Handle validation errors
        if (err.response?.data?.errors) {
          Object.entries(err.response.data.errors).forEach(([field, message]) => {
            setFieldError(field, message);
          });
          
          // Show the first error in the snackbar
          const firstError = Object.values(err.response.data.errors)[0];
          setSnackbar({
            open: true,
            message: Array.isArray(firstError) ? firstError[0] : firstError,
            severity: 'error',
          });
        } else {
          const errorMessage = err.response?.data?.message || 'Failed to save assignment';
          setError(errorMessage);
          setSnackbar({
            open: true,
            message: errorMessage,
            severity: 'error',
          });
        }
      } finally {
        setIsSubmitting(false);
        setSubmitting(false);
      }
    },
  });

  const handleFileChange = (event) => {
    const files = Array.from(event.target.files || []);
    
    // Filter out files that are too large (> 10MB)
    const validFiles = files.filter(file => file.size <= 10 * 1024 * 1024);
    
    if (validFiles.length !== files.length) {
      setSnackbar({
        open: true,
        message: 'Some files were too large (max 10MB) and were not added.',
        severity: 'warning',
      });
    }
    
    if (validFiles.length === 0) return;
    
    // Update formik values
    formik.setFieldValue('files', [...(formik.values.files || []), ...validFiles]);
    
    // Create previews for new files
    const newPreviews = validFiles.map(file => ({
      id: `new-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: file.name,
      url: URL.createObjectURL(file),
      type: file.type,
      size: file.size,
      isNew: true,
      isRemoved: false
    }));
    
    setFilePreviews(prev => [...prev, ...newPreviews]);
    
    // Reset file input to allow selecting the same file again
    event.target.value = null;
  };

  const removeFile = (index) => {
    const fileToRemove = filePreviews[index];
    
    if (fileToRemove.isExisting) {
      // Mark existing file as removed instead of deleting it
      const updatedPreviews = [...filePreviews];
      updatedPreviews[index] = {
        ...fileToRemove,
        isRemoved: true
      };
      setFilePreviews(updatedPreviews);
    } else {
      // For new files that haven't been uploaded yet
      const newFiles = [...formik.values.files];
      const newPreviews = [...filePreviews];
      
      // Revoke object URL to prevent memory leaks
      if (newPreviews[index]?.url?.startsWith('blob:')) {
        URL.revokeObjectURL(newPreviews[index].url);
      }
      
      newFiles.splice(index, 1);
      newPreviews.splice(index, 1);
      
      formik.setFieldValue('files', newFiles);
      setFilePreviews(newPreviews);
    }
  };
  
  const restoreFile = (index) => {
    const updatedPreviews = [...filePreviews];
    updatedPreviews[index] = {
      ...updatedPreviews[index],
      isRemoved: false
    };
    setFilePreviews(updatedPreviews);
  };
  
  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };
  
  const getFileIcon = (fileType) => {
    if (!fileType) return <DescriptionIcon />;
    
    const type = fileType.split('/')[0];
    const extension = fileType.split('/').pop();
    
    switch (type) {
      case 'image':
        return <ImageIcon />;
      case 'application':
        if (extension.includes('pdf')) return <PictureAsPdfIcon />;
        if (extension.includes('word') || extension.includes('document')) return <DescriptionIcon />;
        if (extension.includes('excel') || extension.includes('sheet')) return <TableChartIcon />;
        if (extension.includes('powerpoint') || extension.includes('presentation')) return <SlideshowIcon />;
        if (extension.includes('zip') || extension.includes('compressed')) return <FolderZipIcon />;
        return <InsertDriveFileIcon />;
      case 'text':
        return <ArticleIcon />;
      case 'video':
        return <VideocamIcon />;
      case 'audio':
        return <AudiotrackIcon />;
      default:
        return <InsertDriveFileIcon />;
    }
  };

  // Handle loading state
  if (isLoading) {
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
          {mode === 'edit' ? 'Loading assignment details...' : 'Preparing assignment form...'}
        </Typography>
      </Box>
    );
  }

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          {mode === 'edit' ? 'Edit Assignment' : 'Create New Assignment'}
        </Typography>
        
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}
        
        <Paper sx={{ p: 3, maxWidth: 1200, mx: 'auto' }}>
          <form onSubmit={formik.handleSubmit}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <TextField
                  fullWidth
                  id="title"
                  name="title"
                  label="Assignment Title"
                  value={formik.values.title}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.title && Boolean(formik.errors.title)}
                  helperText={formik.touched.title && formik.errors.title}
                  margin="normal"
                  disabled={isSubmitting}
                />
                
                <FormControl 
                  fullWidth 
                  margin="normal"
                  error={formik.touched.course && Boolean(formik.errors.course)}
                >
                  <InputLabel>Course</InputLabel>
                  <Select
                    name="course"
                    value={formik.values.course}
                    onChange={formik.handleChange}
                    onBlur={formik.handleBlur}
                    label="Course"
                    disabled={isSubmitting}
                  >
                    <MenuItem value="">
                      <em>Select a course</em>
                    </MenuItem>
                    {courses.map((course) => (
                      <MenuItem key={course._id} value={course._id}>
                        {course.name}
                      </MenuItem>
                    ))}
                  </Select>
                  {formik.touched.course && formik.errors.course && (
                    <FormHelperText>{formik.errors.course}</FormHelperText>
                  )}
                </FormControl>
                
                <Box mt={2} mb={2}>
                  <DatePicker
                    label="Due Date"
                    value={formik.values.dueDate}
                    onChange={(date) => formik.setFieldValue('dueDate', date, true)}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        fullWidth
                        error={formik.touched.dueDate && Boolean(formik.errors.dueDate)}
                        helperText={formik.touched.dueDate && formik.errors.dueDate}
                      />
                    )}
                    disabled={isSubmitting}
                    minDate={new Date()}
                  />
                </Box>
                
                <TextField
                  fullWidth
                  id="totalPoints"
                  name="totalPoints"
                  label="Total Points"
                  type="number"
                  value={formik.values.totalPoints}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.totalPoints && Boolean(formik.errors.totalPoints)}
                  helperText={formik.touched.totalPoints && formik.errors.totalPoints}
                  margin="normal"
                  disabled={isSubmitting}
                  inputProps={{ min: 1, max: 1000, step: 0.5 }}
                />
                
                <TextField
                  fullWidth
                  id="description"
                  name="description"
                  label="Short Description"
                  multiline
                  rows={2}
                  value={formik.values.description}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.description && Boolean(formik.errors.description)}
                  helperText={
                    (formik.touched.description && formik.errors.description) ||
                    `${formik.values.description?.length || 0}/2000`
                  }
                  margin="normal"
                  disabled={isSubmitting}
                />
                
                <TextField
                  fullWidth
                  id="instructions"
                  name="instructions"
                  label="Detailed Instructions (Optional)"
                  multiline
                  rows={6}
                  value={formik.values.instructions}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  error={formik.touched.instructions && Boolean(formik.errors.instructions)}
                  helperText={
                    (formik.touched.instructions && formik.errors.instructions) ||
                    `${formik.values.instructions?.length || 0}/5000`
                  }
                  margin="normal"
                  disabled={isSubmitting}
                />
              </Grid>
              
              <Grid item xs={12} md={4}>
                <Card variant="outlined" sx={{ mb: 3 }}>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Assignment Files
                    </Typography>
                    <Typography variant="body2" color="textSecondary" paragraph>
                      Add supporting files for this assignment (e.g., PDFs, Word docs, etc.)
                    </Typography>
                    
                    <input
                      accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip"
                      style={{ display: 'none' }}
                      id="file-upload"
                      multiple
                      type="file"
                      onChange={handleFileChange}
                      disabled={isSubmitting}
                    />
                    <label htmlFor="file-upload">
                      <Button
                        variant="outlined"
                        component="span"
                        fullWidth
                        disabled={isSubmitting}
                      >
                        Add Files
                      </Button>
                    </label>
                    
                    {filePreviews.length > 0 && (
                      <Box mt={2}>
                        <Typography variant="subtitle2" gutterBottom>
                          Attached Files:
                        </Typography>
                        {filePreviews.map((file, index) => (
                          <FilePreview key={index}>
                            <Box display="flex" alignItems="center">
                              {getFileIcon(file.type)}
                              <Typography variant="body2" sx={{ ml: 1 }}>
                                {file.name}
                              </Typography>
                            </Box>
                            <Box sx={{ ml: 'auto' }}>
                              {file.isRemoved ? (
                                <Tooltip title="Restore file">
                                  <IconButton onClick={() => restoreFile(index)}>
                                    <CloseIcon />
                                  </IconButton>
                                </Tooltip>
                              ) : (
                                <Tooltip title="Remove file">
                                  <IconButton onClick={() => removeFile(index)}>
                                    <DeleteIcon />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </Box>
                          </FilePreview>
                        ))}
                      </Box>
                    )}
                  </CardContent>
                </Card>
                
                <Box display="flex" justifyContent="space-between" mt={3}>
                  <Button
                    variant="outlined"
                    onClick={() => navigate('/instructor/assignments')}
                    disabled={isSubmitting}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    color="primary"
                    disabled={isSubmitting || !formik.isValid}
                  >
                    {isSubmitting ? (
                      <CircularProgress size={24} color="inherit" />
                    ) : mode === 'edit' ? (
                      'Update Assignment'
                    ) : (
                      'Create Assignment'
                    )}
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </form>
        </Paper>
      </Box>
    </LocalizationProvider>
  );
};

export default AssignmentForm;