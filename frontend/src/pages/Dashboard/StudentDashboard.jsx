// src/pages/Dashboard/StudentDashboard.jsx
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from 'react-query';
import { format, parseISO, differenceInDays } from 'date-fns';
import {
  getStudentDashboard,
  getStudentCourses,
  getPendingAssignments,
  getUpcomingQuizzes,
  getAverageGrade,
  getRecentActivities,
  getUpcomingDeadlines
} from '../../api/dashboardApi';

// Material-UI Imports
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Grid,
  Typography,
  useTheme,
  useMediaQuery,
  LinearProgress,
  Avatar,
  Divider,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemSecondaryAction,
  Chip,
  CircularProgress,
  Tooltip,
  Fade,
  Zoom,
  Slide,
  alpha,
  styled
} from '@mui/material';

// Icons
import {
  Book as BookIcon,
  Assignment as AssignmentIcon,
  Quiz as QuizIcon,
  Grade as GradeIcon,
  Event as CalendarIcon,
  School as SchoolIcon,
  CheckCircle as CheckCircleIcon,
  ArrowForward as ArrowForwardIcon,
  EventAvailable as EventAvailableIcon,
  AccessTime as AccessTimeIcon,
  ErrorOutline as ErrorOutlineIcon,
  HighlightOff as HighlightOffIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';

// Styled components
const StyledCard = styled(Card)(({ theme }) => ({
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  transition: 'all 0.3s ease',
  borderRadius: theme.shape.borderRadius * 2,
  boxShadow: theme.shadows[2],
  '&:hover': {
    transform: 'translateY(-4px)',
    boxShadow: theme.shadows[8],
  },
  position: 'relative',
  overflow: 'visible',
  '&::after': {
    content: '""',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    background: `linear-gradient(90deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
    borderTopLeftRadius: theme.shape.borderRadius * 2,
    borderTopRightRadius: theme.shape.borderRadius * 2,
  },
}));

const StatCard = ({ title, value, icon: Icon, color = 'primary', progress, onClick, sx = {} }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <StyledCard 
      elevation={2} 
      onClick={onClick}
      sx={{
        cursor: onClick ? 'pointer' : 'default',
        '&:hover': {
          transform: onClick ? 'translateY(-8px)' : 'none',
        },
        ...sx
      }}
    >
      <CardContent sx={{ flexGrow: 1, p: isMobile ? 2 : 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Box>
            <Typography variant="subtitle2" color="textSecondary" gutterBottom>
              {title}
            </Typography>
            <Box display="flex" alignItems="center">
              <Typography variant="h4" component="div" sx={{ fontWeight: 600, mr: 1 }}>
                {value}
              </Typography>
              {progress !== undefined && (
                <Chip 
                  label={`${progress}%`} 
                  size="small" 
                  color={progress > 70 ? 'success' : progress > 40 ? 'warning' : 'error'}
                  sx={{ height: 20, fontSize: '0.7rem', fontWeight: 600 }}
                />
              )}
            </Box>
          </Box>
          <Box
            sx={{
              backgroundColor: alpha(theme.palette[color].main, 0.1),
              borderRadius: '12px',
              width: 48,
              height: 48,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: theme.palette[color].main,
            }}
          >
            <Icon fontSize="medium" />
          </Box>
        </Box>
        {progress !== undefined && (
          <LinearProgress 
            variant="determinate" 
            value={progress} 
            color={progress > 70 ? 'success' : progress > 40 ? 'warning' : 'error'}
            sx={{ height: 6, borderRadius: 3, mt: 2 }}
          />
        )}
      </CardContent>
    </StyledCard>
  );
};

const ActivityItem = ({ type, title, description, date, course, isNew = false }) => {
  const theme = useTheme();
  const getIcon = () => {
    switch (type) {
      case 'assignment':
        return <AssignmentIcon color="primary" />;
      case 'quiz':
        return <QuizIcon color="secondary" />;
      case 'announcement':
        return <CalendarIcon color="info" />;
      case 'grade':
        return <GradeIcon color="success" />;
      default:
        return <EventAvailableIcon color="action" />;
    }
  };

  return (
    <Fade in={true}>
      <ListItem 
        alignItems="flex-start" 
        sx={{
          mb: 1,
          borderRadius: 2,
          bgcolor: isNew ? alpha(theme.palette.primary.light, 0.05) : 'transparent',
          borderLeft: `3px solid ${isNew ? theme.palette.primary.main : 'transparent'}`,
          transition: 'all 0.2s',
          '&:hover': {
            bgcolor: theme.palette.action.hover,
          },
        }}
      >
        <ListItemAvatar>
          <Avatar sx={{ bgcolor: 'transparent' }}>
            {getIcon()}
          </Avatar>
        </ListItemAvatar>
        <ListItemText
          primary={
            <Box display="flex" alignItems="center">
              <Typography variant="subtitle1" component="span" sx={{ fontWeight: 600 }}>
                {title}
              </Typography>
              {isNew && (
                <Chip 
                  label="New" 
                  size="small" 
                  color="primary" 
                  sx={{ ml: 1, height: 18, fontSize: '0.6rem' }} 
                />
              )}
            </Box>
          }
          secondary={
            <>
              <Typography component="span" variant="body2" color="text.primary">
                {description}
              </Typography>
              <br />
              <Box display="flex" alignItems="center" mt={0.5}>
                <Typography variant="caption" color="textSecondary" sx={{ display: 'flex', alignItems: 'center' }}>
                  <SchoolIcon fontSize="inherit" sx={{ mr: 0.5 }} />
                  {course}
                </Typography>
                <Typography variant="caption" color="textSecondary" sx={{ mx: 1 }}>•</Typography>
                <Typography variant="caption" color="textSecondary">
                  {format(parseISO(date), 'MMM d, yyyy h:mm a')}
                </Typography>
              </Box>
            </>
          }
        />
      </ListItem>
    </Fade>
  );
};

const DeadlineItem = ({ title, type, dueDate, course }) => {
  const theme = useTheme();
  const daysLeft = differenceInDays(parseISO(dueDate), new Date());
  
  const getStatusProps = () => {
    if (daysLeft < 0) {
      return {
        color: 'error',
        icon: <HighlightOffIcon fontSize="small" />,
        label: 'Overdue',
      };
    } else if (daysLeft === 0) {
      return {
        color: 'warning',
        icon: <AccessTimeIcon fontSize="small" />,
        label: 'Due today',
      };
    } else if (daysLeft <= 3) {
      return {
        color: 'warning',
        icon: <AccessTimeIcon fontSize="small" />,
        label: `Due in ${daysLeft} day${daysLeft > 1 ? 's' : ''}`,
      };
    } else {
      return {
        color: 'primary',
        icon: <EventAvailableIcon fontSize="small" />,
        label: `Due in ${daysLeft} days`,
      };
    }
  };

  const status = getStatusProps();

  return (
    <Slide direction="up" in={true} timeout={500}>
      <ListItem 
        sx={{
          mb: 1,
          borderRadius: 2,
          bgcolor: theme.palette.background.paper,
          boxShadow: theme.shadows[1],
          '&:hover': {
            boxShadow: theme.shadows[4],
          },
          transition: 'all 0.2s',
        }}
      >
        <ListItemAvatar>
          <Avatar sx={{ bgcolor: theme.palette[status.color].light, color: theme.palette[status.color].dark }}>
            {status.icon}
          </Avatar>
        </ListItemAvatar>
        <ListItemText
          primary={
            <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
              {title}
            </Typography>
          }
          secondary={
            <Box display="flex" alignItems="center" flexWrap="wrap">
              <Chip 
                label={type === 'assignment' ? 'Assignment' : 'Quiz'} 
                size="small" 
                variant="outlined"
                sx={{ 
                  mr: 1, 
                  mb: 0.5,
                  fontSize: '0.65rem',
                  height: 20,
                  borderColor: theme.palette[type === 'assignment' ? 'primary' : 'secondary'].main,
                  color: theme.palette[type === 'assignment' ? 'primary' : 'secondary'].main,
                  '& .MuiChip-label': {
                    px: 1,
                  },
                }}
              />
              <Typography variant="caption" color="textSecondary" sx={{ display: 'flex', alignItems: 'center' }}>
                <SchoolIcon fontSize="inherit" sx={{ mr: 0.5 }} />
                {course}
              </Typography>
              <Typography variant="caption" color="textSecondary" sx={{ mx: 1 }}>•</Typography>
              <Typography variant="caption" color={status.color} sx={{ fontWeight: 600 }}>
                {status.label}
              </Typography>
            </Box>
          }
        />
        <ListItemSecondaryAction>
          <Tooltip title={format(parseISO(dueDate), 'MMM d, yyyy h:mm a')}>
            <Chip
              label={format(parseISO(dueDate), 'MMM d')}
              size="small"
              variant="outlined"
              sx={{
                borderColor: theme.palette.divider,
                '& .MuiChip-label': {
                  px: 1,
                  fontSize: '0.7rem',
                },
              }}
            />
          </Tooltip>
        </ListItemSecondaryAction>
      </ListItem>
    </Slide>
  );
};

const StudentDashboard = () => {
  const theme = useTheme();
  const navigate = useNavigate();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  // Fetch all data using React Query
  const {
    data: dashboardData,
    isLoading: isDashboardLoading,
  } = useQuery('studentDashboard', getStudentDashboard);

  const {
    data: courses = [],
    isLoading: isCoursesLoading,
  } = useQuery('studentCourses', getStudentCourses);

  const {
    data: pendingAssignments = [],
    isLoading: isAssignmentsLoading,
  } = useQuery('pendingAssignments', getPendingAssignments);

  const {
    data: upcomingQuizzes = [],
    isLoading: isQuizzesLoading,
  } = useQuery('upcomingQuizzes', getUpcomingQuizzes);

  const {
    data: averageGrade = { averageGrade: 'N/A', numericGrade: 0 },
    isLoading: isGradeLoading,
  } = useQuery('averageGrade', getAverageGrade);

  const {
    data: recentActivities = [],
    isLoading: isActivitiesLoading,
  } = useQuery('recentActivities', () => getRecentActivities(5));

  const {
    data: upcomingDeadlines = [],
    isLoading: isDeadlinesLoading,
  } = useQuery('upcomingDeadlines', getUpcomingDeadlines);

  const isLoading = isDashboardLoading || isCoursesLoading || isAssignmentsLoading || 
                   isQuizzesLoading || isGradeLoading || isActivitiesLoading || isDeadlinesLoading;

  // Calculate progress for courses
  const getCourseProgress = (courseId) => {
    // This is a simplified example - you would typically get this from the API
    return Math.floor(Math.random() * 100);
  };

  // Handle navigation
  const handleNavigate = (path) => {
    navigate(path);
  };

  // Render loading state
  if (isLoading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="60vh"
        flexDirection="column"
      >
        <CircularProgress size={60} thickness={4} />
        <Typography variant="h6" color="textSecondary" sx={{ mt: 2 }}>
          Loading your dashboard...
        </Typography>
      </Box>
    );
  }

  // Render error state
  if (dashboardData?.error) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="60vh"
        flexDirection="column"
        textAlign="center"
        p={3}
      >
        <ErrorOutlineIcon color="error" style={{ fontSize: 60, marginBottom: 16 }} />
        <Typography variant="h5" gutterBottom>
          Oops! Something went wrong
        </Typography>
        <Typography color="textSecondary" paragraph>
          {dashboardData.error.message || 'Failed to load dashboard data. Please try again later.'}
        </Typography>
        <Button
          variant="contained"
          color="primary"
          onClick={() => window.location.reload()}
          startIcon={<RefreshIcon />}
        >
          Retry
        </Button>
      </Box>
    );
  }

  // Extract data from dashboard response
  const stats = dashboardData?.stats || {};
  const { 
    totalCourses = 0, 
    pendingAssignments: pendingCount = 0, 
    averageGrade: avgGrade = 'N/A', 
    upcomingQuizzes: quizCount = 0 
  } = stats;

  return (
    <Box sx={{ flexGrow: 1, p: isMobile ? 2 : 3 }}>
      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard 
            title="My Courses" 
            value={totalCourses} 
            icon={BookIcon} 
            color="primary"
            onClick={() => handleNavigate('/student/courses')}
            sx={{ '&:hover': { transform: 'translateY(-8px)' } }}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard 
            title="Pending Assignments" 
            value={pendingCount} 
            icon={AssignmentIcon} 
            color="warning"
            onClick={() => handleNavigate('/student/assignments')}
            sx={{ '&:hover': { transform: 'translateY(-8px)' } }}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard 
            title="Average Grade" 
            value={avgGrade} 
            icon={GradeIcon} 
            color="success"
            progress={averageGrade.numericGrade || 0}
            onClick={() => handleNavigate('/student/grades')}
            sx={{ '&:hover': { transform: 'translateY(-8px)' } }}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard 
            title="Upcoming Quizzes" 
            value={quizCount} 
            icon={QuizIcon} 
            color="info"
            onClick={() => handleNavigate('/student/quizzes')}
            sx={{ '&:hover': { transform: 'translateY(-8px)' } }}
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Left Column */}
        <Grid item xs={12} lg={8}>
          {/* My Courses */}
          <StyledCard sx={{ mb: 3 }}>
            <CardHeader
              title="My Courses"
              titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
              action={
                <Button 
                  size="small" 
                  color="primary" 
                  endIcon={<ArrowForwardIcon />}
                  onClick={() => handleNavigate('/student/courses')}
                >
                  View All
                </Button>
              }
            />
            <CardContent>
              {courses.length > 0 ? (
                <Grid container spacing={2}>
                  {courses.slice(0, 3).map((course) => (
                    <Grid item xs={12} sm={6} md={4} key={course._id}>
                      <Zoom in={true} style={{ transitionDelay: '100ms' }}>
                        <Card 
                          sx={{ 
                            height: '100%',
                            display: 'flex',
                            flexDirection: 'column',
                            cursor: 'pointer',
                            '&:hover': {
                              boxShadow: theme.shadows[8],
                            },
                            transition: 'all 0.3s',
                          }}
                          onClick={() => handleNavigate(`/student/courses/${course._id}`)}
                        >
                          <Box 
                            sx={{ 
                              height: 120,
                              background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                              position: 'relative',
                              overflow: 'hidden',
                            }}
                          >
                            <Box
                              sx={{
                                position: 'absolute',
                                top: 0,
                                left: 0,
                                right: 0,
                                bottom: 0,
                                background: 'rgba(0,0,0,0.2)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white',
                              }}
                            >
                              <SchoolIcon fontSize="large" />
                            </Box>
                          </Box>
                          <CardContent sx={{ flexGrow: 1 }}>
                            <Typography variant="subtitle1" fontWeight={600} gutterBottom noWrap>
                              {course.title}
                            </Typography>
                            <Typography variant="body2" color="textSecondary" gutterBottom>
                              {course.instructor}
                            </Typography>
                            <Box sx={{ mt: 2 }}>
                              <Box display="flex" justifyContent="space-between" mb={1}>
                                <Typography variant="caption" color="textSecondary">
                                  Progress
                                </Typography>
                                <Typography variant="caption" fontWeight={600}>
                                  {getCourseProgress(course._id)}%
                                </Typography>
                              </Box>
                              <LinearProgress 
                                variant="determinate" 
                                value={getCourseProgress(course._id)} 
                                color="primary"
                                sx={{ height: 6, borderRadius: 3 }}
                              />
                            </Box>
                          </CardContent>
                        </Card>
                      </Zoom>
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Box textAlign="center" py={4}>
                  <Typography variant="body1" color="textSecondary">
                    You are not enrolled in any courses yet.
                  </Typography>
                  <Button 
                    variant="outlined" 
                    color="primary" 
                    sx={{ mt: 2 }}
                    onClick={() => handleNavigate('/courses')}
                  >
                    Browse Courses
                  </Button>
                </Box>
              )}
            </CardContent>
          </StyledCard>

          {/* Recent Activities */}
          <StyledCard>
            <CardHeader
              title="Recent Activities"
              titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
              action={
                <Button 
                  size="small" 
                  color="primary" 
                  endIcon={<ArrowForwardIcon />}
                  onClick={() => handleNavigate('/student/activities')}
                >
                  View All
                </Button>
              }
            />
            <CardContent>
              {recentActivities.length > 0 ? (
                <List disablePadding>
                  {recentActivities.map((activity, index) => (
                    <React.Fragment key={activity._id}>
                      <ActivityItem
                        type={activity.type}
                        title={activity.title}
                        description={activity.description}
                        date={activity.createdAt}
                        course={activity.course?.title || 'General'}
                        isNew={index < 2} // Mark first 2 activities as new
                      />
                      {index < recentActivities.length - 1 && <Divider variant="inset" component="li" />}
                    </React.Fragment>
                  ))}
                </List>
              ) : (
                <Box textAlign="center" py={4}>
                  <EventAvailableIcon color="action" fontSize="large" />
                  <Typography variant="body1" color="textSecondary" sx={{ mt: 1 }}>
                    No recent activities to show.
                  </Typography>
                </Box>
              )}
            </CardContent>
          </StyledCard>
        </Grid>

        {/* Right Column */}
        <Grid item xs={12} lg={4}>
          {/* Upcoming Deadlines */}
          <StyledCard sx={{ mb: 3 }}>
            <CardHeader
              title="Upcoming Deadlines"
              titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
              action={
                <Button 
                  size="small" 
                  color="primary" 
                  endIcon={<ArrowForwardIcon />}
                  onClick={() => handleNavigate('/student/calendar')}
                >
                  View Calendar
                </Button>
              }
            />
            <CardContent>
              {upcomingDeadlines.length > 0 ? (
                <List disablePadding>
                  {upcomingDeadlines.slice(0, 5).map((deadline, index) => (
                    <React.Fragment key={`${deadline.type}-${deadline.id}`}>
                      <DeadlineItem
                        title={deadline.title}
                        type={deadline.type}
                        dueDate={deadline.dueDate}
                        course={deadline.course}
                      />
                      {index < Math.min(upcomingDeadlines.length - 1, 4) && (
                        <Divider variant="inset" component="li" sx={{ my: 1 }} />
                      )}
                    </React.Fragment>
                  ))}
                </List>
              ) : (
                <Box textAlign="center" py={4}>
                  <CalendarIcon color="action" fontSize="large" />
                  <Typography variant="body1" color="textSecondary" sx={{ mt: 1 }}>
                    No upcoming deadlines.
                  </Typography>
                </Box>
              )}
            </CardContent>
          </StyledCard>

          {/* Quick Actions */}
          <StyledCard>
            <CardHeader
              title="Quick Actions"
              titleTypographyProps={{ variant: 'h6', fontWeight: 600 }}
            />
            <CardContent>
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<AssignmentIcon />}
                    onClick={() => handleNavigate('/student/assignments/new')}
                    sx={{ py: 1.5, textTransform: 'none' }}
                  >
                    Submit Assignment
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<QuizIcon />}
                    onClick={() => handleNavigate('/student/quizzes/available')}
                    sx={{ py: 1.5, textTransform: 'none' }}
                  >
                    Take Quiz
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<GradeIcon />}
                    onClick={() => handleNavigate('/student/grades')}
                    sx={{ py: 1.5, textTransform: 'none' }}
                  >
                    View Grades
                  </Button>
                </Grid>
                <Grid item xs={6}>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<BookIcon />}
                    onClick={() => handleNavigate('/student/courses')}
                    sx={{ py: 1.5, textTransform: 'none' }}
                  >
                    My Courses
                  </Button>
                </Grid>
              </Grid>
            </CardContent>
          </StyledCard>
        </Grid>
      </Grid>
    </Box>
  );
};

export default StudentDashboard;