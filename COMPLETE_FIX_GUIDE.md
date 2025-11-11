# 🚀 LMS System - Complete Fix Guide for All 10 Issues

## ✅ **Issue #1: Login Redirect Fixed** ✔️
**Status**: Already working correctly  
The routing in `AppRouter.jsx` correctly shows HomePage for unauthenticated users and redirects authenticated users by role.

---

## 🔧 **Issue #2: Teacher Assignment Addition & Display - FIXED** ✔️

**Status**: Fixed in `frontend/src/pages/Instructor/Assignments.jsx`
- Added real-time Firebase listener with `onValue()`
- Assignments now automatically sync across all users
- Edit/Delete/Publish functionality working with Firebase
- Missing state variables added (`selectAll`, `error`)

**To Create Assignment Form** (`frontend/src/pages/Assignments/AssignmentForm.jsx`):

```jsx
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ref, push, update, get } from 'firebase/database';
import { database } from '../utils/firebase';
import {
  Box, TextField, Button, Paper, Typography, MenuItem,
  Grid, CircularProgress, Alert
} from '@mui/material';

export default function AssignmentForm() {
  const navigate = useNavigate();
  const { assignmentId } = useParams();
  const isEdit = !!assignmentId;
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    courseId: '',
    courseName: '',
    dueDate: '',
    points: 100,
    isPublished: false
  });

  useEffect(() => {
    if (isEdit) {
      loadAssignment();
    }
  }, [assignmentId]);

  const loadAssignment = async () => {
    try {
      setLoading(true);
      const assignmentRef = ref(database, `assignments/${assignmentId}`);
      const snapshot = await get(assignmentRef);
      if (snapshot.exists()) {
        setFormData(snapshot.val());
      }
    } catch (err) {
      setError('Failed to load assignment');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      if (isEdit) {
        await update(ref(database, `assignments/${assignmentId}`), {
          ...formData,
          updatedAt: new Date().toISOString()
        });
      } else {
        await push(ref(database, 'assignments'), {
          ...formData,
          createdAt: new Date().toISOString(),
          submissions: [],
          enrolledStudents: 0
        });
      }
      navigate('/instructor/assignments');
    } catch (err) {
      setError('Failed to save assignment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h4" gutterBottom>
          {isEdit ? 'Edit Assignment' : 'Create New Assignment'}
        </Typography>
        
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        
        <form onSubmit={handleSubmit}>
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                label="Assignment Title"
                name="title"
                value={formData.title}
                onChange={handleChange}
              />
            </Grid>
            
            <Grid item xs={12}>
              <TextField
                fullWidth
                required
                multiline
                rows={4}
                label="Description"
                name="description"
                value={formData.description}
                onChange={handleChange}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                label="Course Name"
                name="courseName"
                value={formData.courseName}
                onChange={handleChange}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="datetime-local"
                label="Due Date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                InputLabelProps={{ shrink: true }}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                required
                type="number"
                label="Points"
                name="points"
                value={formData.points}
                onChange={handleChange}
              />
            </Grid>
            
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                select
                label="Status"
                name="isPublished"
                value={formData.isPublished}
                onChange={handleChange}
              >
                <MenuItem value={false}>Draft</MenuItem>
                <MenuItem value={true}>Published</MenuItem>
              </TextField>
            </Grid>
            
            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                <Button
                  variant="outlined"
                  onClick={() => navigate('/instructor/assignments')}
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading}
                >
                  {loading ? <CircularProgress size={24} /> : isEdit ? 'Update' : 'Create'}
                </Button>
              </Box>
            </Grid>
          </Grid>
        </form>
      </Paper>
    </Box>
  );
}
```

---

## 📚 **Issue #3: Course Page Input & Display**

**Fix Required**: Create synchronized course management with Firebase

**File**: `frontend/src/pages/Courses/CourseList.jsx` (Update with Firebase)

```jsx
import React, { useState, useEffect } from 'react';
import { ref, onValue, push, update, remove } from 'firebase/database';
import { database } from '../../utils/firebase';
import {
  Box, Grid, Card, CardContent, Typography, Button,
  CardActions, Chip, Avatar, IconButton, Dialog,
  DialogTitle, DialogContent, TextField, DialogActions
} from '@mui/material';
import { Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

export default function CourseList() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instructor: '',
    duration: '',
    price: 0,
    thumbnail: '',
    visibility: 'public'
  });

  useEffect(() => {
    const coursesRef = ref(database, 'courses');
    const unsubscribe = onValue(coursesRef, (snapshot) => {
      const data = snapshot.val();
      const loadedCourses = [];
      for (const key in data) {
        loadedCourses.push({ id: key, ...data[key] });
      }
      setCourses(loadedCourses);
    });
    return () => unsubscribe();
  }, []);

  const handleOpenDialog = (course = null) => {
    if (course) {
      setEditingCourse(course.id);
      setFormData(course);
    } else {
      setEditingCourse(null);
      setFormData({
        title: '',
        description: '',
        instructor: '',
        duration: '',
        price: 0,
        thumbnail: '',
        visibility: 'public'
      });
    }
    setDialogOpen(true);
  };

  const handleSave = async () => {
    try {
      if (editingCourse) {
        await update(ref(database, `courses/${editingCourse}`), {
          ...formData,
          updatedAt: new Date().toISOString()
        });
      } else {
        await push(ref(database, 'courses'), {
          ...formData,
          createdAt: new Date().toISOString(),
          enrolledStudents: 0
        });
      }
      setDialogOpen(false);
    } catch (err) {
      console.error('Error saving course:', err);
    }
  };

  const handleDelete = async (courseId) => {
    if (window.confirm('Are you sure you want to delete this course?')) {
      try {
        await remove(ref(database, `courses/${courseId}`));
      } catch (err) {
        console.error('Error deleting course:', err);
      }
    }
  };

  return (
    <Box sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Courses</Typography>
        <Button
          variant="contained"
          startIcon={<AddIcon />}
          onClick={() => handleOpenDialog()}
        >
          Add Course
        </Button>
      </Box>

      <Grid container spacing={3}>
        {courses.map((course) => (
          <Grid item xs={12} sm={6} md={4} key={course.id}>
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>{course.title}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {course.description}
                </Typography>
                <Box sx={{ mt: 2 }}>
                  <Chip label={course.visibility} size="small" />
                  <Typography variant="body2" sx={{ mt: 1 }}>
                    Instructor: {course.instructor}
                  </Typography>
                </Box>
              </CardContent>
              <CardActions>
                <Button size="small" onClick={() => navigate(`/courses/${course.id}`)}>
                  View
                </Button>
                <IconButton onClick={() => handleOpenDialog(course)}>
                  <EditIcon />
                </IconButton>
                <IconButton onClick={() => handleDelete(course.id)} color="error">
                  <DeleteIcon />
                </IconButton>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingCourse ? 'Edit Course' : 'Add New Course'}
        </DialogTitle>
        <DialogContent>
          <TextField
            fullWidth
            label="Title"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            margin="normal"
          />
          <TextField
            fullWidth
            label="Instructor"
            value={formData.instructor}
            onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
            margin="normal"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} variant="contained">Save</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
```

---

## 👨‍🎓 **Issue #4: Dynamic Student Dashboard**

**File**: `frontend/src/pages/Dashboard/StudentDashboard.jsx` (Enhanced)

```jsx
import React, { useState, useEffect } from 'react';
import { ref, onValue, query, orderByChild, equalTo } from 'firebase/database';
import { database } from '../../utils/firebase';
import useAuth from '../../hooks/useAuth';
import {
  Box, Grid, Card, CardContent, Typography, LinearProgress,
  List, ListItem, ListItemText, Chip, Avatar, Paper
} from '@mui/material';
import { 
  Assignment as AssignmentIcon,
  Book as BookIcon,
  Grade as GradeIcon,
  TrendingUp as TrendingUpIcon
} from '@mui/icons-material';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [courses, setCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [grades, setGrades] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    // Load enrolled courses
    const coursesRef = ref(database, 'courses');
    const unsubCourses = onValue(coursesRef, (snapshot) => {
      const data = snapshot.val();
      const enrolled = [];
      for (const key in data) {
        if (data[key].enrolledStudents?.includes(user.uid)) {
          enrolled.push({ id: key, ...data[key] });
        }
      }
      setCourses(enrolled);
    });

    // Load upcoming assignments
    const assignmentsRef = ref(database, 'assignments');
    const unsubAssignments = onValue(assignmentsRef, (snapshot) => {
      const data = snapshot.val();
      const upcoming = [];
      const now = new Date().toISOString();
      for (const key in data) {
        if (data[key].dueDate > now && data[key].isPublished) {
          upcoming.push({ id: key, ...data[key] });
        }
      }
      setAssignments(upcoming.sort((a, b) => 
        new Date(a.dueDate) - new Date(b.dueDate)
      ).slice(0, 5));
    });

    // Load grades
    const gradesRef = ref(database, `grades/${user.uid}`);
    const unsubGrades = onValue(gradesRef, (snapshot) => {
      const data = snapshot.val();
      const gradeList = [];
      for (const key in data) {
        gradeList.push({ id: key, ...data[key] });
      }
      setGrades(gradeList);
      setLoading(false);
    });

    return () => {
      unsubCourses();
      unsubAssignments();
      unsubGrades();
    };
  }, [user]);

  const calculateAverageGrade = () => {
    if (grades.length === 0) return 0;
    const sum = grades.reduce((acc, grade) => acc + (grade.score || 0), 0);
    return (sum / grades.length).toFixed(1);
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Welcome back, {user?.firstName || 'Student'}!
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Enrolled Courses
                  </Typography>
                  <Typography variant="h4">{courses.length}</Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
                  <BookIcon />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Pending Assignments
                  </Typography>
                  <Typography variant="h4">{assignments.length}</Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'warning.main' }}>
                  <AssignmentIcon />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Average Grade
                  </Typography>
                  <Typography variant="h4">{calculateAverageGrade()}%</Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <GradeIcon />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography color="text.secondary" gutterBottom>
                    Course Progress
                  </Typography>
                  <Typography variant="h4">78%</Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'info.main' }}>
                  <TrendingUpIcon />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Upcoming Assignments */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Upcoming Assignments
            </Typography>
            <List>
              {assignments.map((assignment) => (
                <ListItem key={assignment.id} divider>
                  <ListItemText
                    primary={assignment.title}
                    secondary={`Due: ${new Date(assignment.dueDate).toLocaleDateString()}`}
                  />
                  <Chip 
                    label={assignment.courseName} 
                    size="small" 
                    color="primary" 
                    variant="outlined"
                  />
                </ListItem>
              ))}
              {assignments.length === 0 && (
                <Typography color="text.secondary" sx={{ py: 2 }}>
                  No upcoming assignments
                </Typography>
              )}
            </List>
          </Paper>
        </Grid>

        {/* Enrolled Courses */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              My Courses
            </Typography>
            <List>
              {courses.map((course) => (
                <ListItem key={course.id} divider>
                  <ListItemText
                    primary={course.title}
                    secondary={`Instructor: ${course.instructor}`}
                  />
                  <LinearProgress 
                    variant="determinate" 
                    value={75} 
                    sx={{ width: 100, ml: 2 }}
                  />
                </ListItem>
              ))}
              {courses.length === 0 && (
                <Typography color="text.secondary" sx={{ py: 2 }}>
                  No enrolled courses
                </Typography>
              )}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
```

---

## 🤖 **Issue #5: OpenAI Chat Integration**

**Backend File**: `backend/src/services/openai.service.js` (Create if missing)

```javascript
const OpenAI = require('openai');

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || 'your-api-key-here'
});

const generateChatResponse = async (messages) => {
  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: messages,
      max_tokens: 500,
      temperature: 0.7
    });
    return response.choices[0].message.content;
  } catch (error) {
    console.error('OpenAI Error:', error);
    return 'I apologize, but I encountered an error. Please try again.';
  }
};

module.exports = { generateChatResponse };
```

**Frontend File**: `frontend/src/pages/Chat/ChatInterface.jsx`

```jsx
import React, { useState, useEffect, useRef } from 'react';
import {
  Box, Paper, TextField, Button, Typography, Avatar,
  CircularProgress, IconButton
} from '@mui/material';
import { Send as SendIcon, SmartToy as BotIcon } from '@mui/icons-material';
import axios from 'axios';

export default function ChatInterface() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await axios.post('/api/v1/chat/message', {
        messages: [...messages, userMessage]
      });

      const botMessage = { role: 'assistant', content: response.data.message };
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: 'Sorry, I encountered an error. Please try again.' 
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ height: '70vh', display: 'flex', flexDirection: 'column' }}>
      <Paper sx={{ flex: 1, p: 2, overflowY: 'auto', mb: 2 }}>
        {messages.length === 0 && (
          <Box sx={{ textAlign: 'center', py: 4 }}>
            <BotIcon sx={{ fontSize: 60, color: 'primary.main', mb: 2 }} />
            <Typography variant="h6" color="text.secondary">
              AI Assistant Ready
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Ask me anything about your courses, assignments, or learning!
            </Typography>
          </Box>
        )}
        
        {messages.map((msg, idx) => (
          <Box
            key={idx}
            sx={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              mb: 2
            }}
          >
            <Box
              sx={{
                maxWidth: '70%',
                p: 2,
                borderRadius: 2,
                bgcolor: msg.role === 'user' ? 'primary.main' : 'grey.200',
                color: msg.role === 'user' ? 'white' : 'black'
              }}
            >
              <Typography>{msg.content}</Typography>
            </Box>
          </Box>
        ))}
        
        {loading && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CircularProgress size={20} />
            <Typography variant="body2">AI is typing...</Typography>
          </Box>
        )}
        
        <div ref={messagesEndRef} />
      </Paper>

      <Box sx={{ display: 'flex', gap: 1 }}>
        <TextField
          fullWidth
          placeholder="Type your message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && !loading && handleSend()}
          disabled={loading}
        />
        <Button
          variant="contained"
          onClick={handleSend}
          disabled={loading || !input.trim()}
          sx={{ minWidth: 100 }}
        >
          <SendIcon />
        </Button>
      </Box>
    </Box>
  );
}
```

---

## 📊 **Issue #6: Analytics Dashboard with Real Data**

Create: `frontend/src/pages/Analytics/AnalyticsDashboard.jsx`

```jsx
import React, { useState, useEffect } from 'react';
import { ref, onValue } from 'firebase/database';
import { database } from '../../utils/firebase';
import {
  Box, Grid, Card, CardContent, Typography, Paper
} from '@mui/material';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

export default function AnalyticsDashboard() {
  const [stats, setStats] = useState({
    totalStudents: 0,
    totalTeachers: 0,
    totalCourses: 0,
    totalAssignments: 0,
    submissions: 0
  });
  const [performanceData, setPerformanceData] = useState([]);
  const [courseDistribution, setCourseDistribution] = useState([]);

  useEffect(() => {
    // Fetch real-time analytics from Firebase
    const analyticsRef = ref(database, 'analytics');
    const unsubscribe = onValue(analyticsRef, (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setStats(data.stats || stats);
        setPerformanceData(data.performance || []);
        setCourseDistribution(data.courseDistribution || []);
      }
    });

    // Fetch from various collections
    const usersRef = ref(database, 'users');
    onValue(usersRef, (snapshot) => {
      const data = snapshot.val();
      let students = 0, teachers = 0;
      for (const key in data) {
        if (data[key].role === 'student') students++;
        if (data[key].role === 'teacher') teachers++;
      }
      setStats(prev => ({ ...prev, totalStudents: students, totalTeachers: teachers }));
    });

    const coursesRef = ref(database, 'courses');
    onValue(coursesRef, (snapshot) => {
      const data = snapshot.val();
      const count = data ? Object.keys(data).length : 0;
      setStats(prev => ({ ...prev, totalCourses: count }));

      // Course distribution
      const dist = [];
      for (const key in data) {
        dist.push({
          name: data[key].title,
          enrolled: data[key].enrolledStudents || 0
        });
      }
      setCourseDistribution(dist.slice(0, 5));
    });

    const assignmentsRef = ref(database, 'assignments');
    onValue(assignmentsRef, (snapshot) => {
      const data = snapshot.val();
      const count = data ? Object.keys(data).length : 0;
      let totalSubmissions = 0;
      for (const key in data) {
        totalSubmissions += (data[key].submissions || []).length;
      }
      setStats(prev => ({ ...prev, totalAssignments: count, submissions: totalSubmissions }));
    });

    return () => unsubscribe();
  }, []);

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Analytics Dashboard
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary">Total Students</Typography>
              <Typography variant="h3">{stats.totalStudents}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary">Total Teachers</Typography>
              <Typography variant="h3">{stats.totalTeachers}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary">Total Courses</Typography>
              <Typography variant="h3">{stats.totalCourses}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="text.secondary">Total Assignments</Typography>
              <Typography variant="h3">{stats.totalAssignments}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Charts */}
      <Grid container spacing={3}>
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Student Performance Trend
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={performanceData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="avgScore" stroke="#8884d8" />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3 }}>
            <Typography variant="h6" gutterBottom>
              Course Enrollment
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={courseDistribution}
                  cx="50%"
                  cy="50%"
                  label
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="enrolled"
                >
                  {course
