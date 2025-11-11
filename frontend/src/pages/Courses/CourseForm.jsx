import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import { toast } from 'react-toastify';
import { getCourseById, createCourse, updateCourse } from '../../api/courseApi';
import { api } from '../../services/courseService';
import Loader from '../../components/Loader';

const validationSchema = Yup.object({
  title: Yup.string()
    .min(3, 'Title must be at least 3 characters')
    .max(100, 'Title must be at most 100 characters')
    .required('Title is required'),
  description: Yup.string()
    .min(10, 'Description must be at least 10 characters')
    .max(1000, 'Description must be at most 1000 characters'),
  category: Yup.string().required('Category is required'),
  level: Yup.string().required('Level is required'),
  price: Yup.number().min(0, 'Price cannot be negative').required('Price is required'),
  isPublished: Yup.boolean(),
  instructorId: Yup.string().required('Instructor is required'),
});

const CourseForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = React.useState(!!id);
    const [instructors, setInstructors] = useState([]);
  const [loadingInstructors, setLoadingInstructors] = useState(false);

  const [initialValues, setInitialValues] = useState({
    title: '',
    description: '',
    category: '',
    level: 'beginner',
    price: 0,
    isPublished: false,
    instructorId: '',
  });

  useEffect(() => {
    const fetchInstructors = async () => {
      try {
        setLoadingInstructors(true);
        const response = await api.get('/users', { 
          params: { 
            role: 'instructor',
            status: 'active'
          } 
        });
        setInstructors(response.data || []);
      } catch (error) {
        console.error('Error fetching instructors:', error);
        toast.error('Failed to load instructors');
      } finally {
        setLoadingInstructors(false);
      }
    };

    const fetchCourse = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        const course = await getCourseById(id);
        setInitialValues({
          title: course.title || '',
          description: course.description || '',
          category: course.category || '',
          level: course.level || 'beginner',
          price: course.price ?? 0,
          isPublished: course.isPublished ?? false,
          instructorId: course.instructorId || '',
        });
      } catch (error) {
        console.error('Error fetching course:', error);
        toast.error('Failed to load course');
        navigate('/courses');
      } finally {
        setLoading(false);
      }
    };

    fetchInstructors();
    if (id) {
      fetchCourse();
    }
  }, [id, navigate]);

  const handleSubmit = async (values, { setSubmitting }) => {
    try {
      const courseData = {
        ...values,
        title: values.title.trim(),
        description: values.description.trim(),
      };

      if (id) {
        await updateCourse(id, courseData);
        toast.success('Course updated successfully');
      } else {
        await createCourse(courseData);
        toast.success('Course created successfully');
      }
      navigate('/courses');
    } catch (err) {
      toast.error(err.message || 'Failed to save course');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || loadingInstructors) return <Loader />;

  return (
    <div className="max-w-4xl mx-auto p-8 bg-white shadow-lg rounded-xl relative">
      <h2 className="text-3xl font-semibold mb-8">
        {id ? 'Edit Course' : 'Create New Course'}
      </h2>

      <Formik
        initialValues={initialValues}
        validationSchema={validationSchema}
        onSubmit={handleSubmit}
        enableReinitialize={true}
      >
        {({ isSubmitting, errors, touched, values, handleChange, handleBlur }) => (
          <Form className="space-y-6">
            <div className="space-y-4 text-gray-800">
              {/* Title */}
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={values.title || ''}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={`mt-1 block w-full rounded-md border text-gray-900 bg-white ${
                    errors.title && touched.title
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                      : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
                  } py-2 px-3 shadow-sm focus:ring focus:ring-opacity-50`}
                />
                {errors.title && touched.title && (
                  <p className="mt-1 text-sm text-red-600">{errors.title}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows="4"
                  value={values.description || ''}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={`mt-1 block w-full rounded-md border text-gray-900 bg-white ${
                    errors.description && touched.description
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                      : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
                  } py-2 px-3 shadow-sm focus:ring focus:ring-opacity-50`}
                />
                {errors.description && touched.description && (
                  <p className="mt-1 text-sm text-red-600">{errors.description}</p>
                )}
              </div>

              {/* Category & Level */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="category" className="block text-sm font-medium text-gray-700">
                    Category <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="category"
                    name="category"
                    value={values.category || ''}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`mt-1 block w-full rounded-md border text-gray-900 bg-white ${
                      errors.category && touched.category
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
                    } py-2 px-3 shadow-sm focus:ring focus:ring-opacity-50`}
                  >
                    <option value="">Select a category</option>
                    <option value="web">Web Development</option>
                    <option value="mobile">Mobile Development</option>
                    <option value="data">Data Science</option>
                    <option value="design">Design</option>
                    <option value="business">Business</option>
                  </select>
                  {errors.category && touched.category && (
                    <p className="mt-1 text-sm text-red-600">{errors.category}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="level" className="block text-sm font-medium text-gray-700">
                    Level <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="level"
                    name="level"
                    value={values.level || 'beginner'}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`mt-1 block w-full rounded-md border text-gray-900 bg-white ${
                      errors.level && touched.level
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
                    } py-2 px-3 shadow-sm focus:ring focus:ring-opacity-50`}
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                  {errors.level && touched.level && (
                    <p className="mt-1 text-sm text-red-600">{errors.level}</p>
                  )}
                </div>
              </div>

              {/* Instructor */}
              <div>
                <label htmlFor="instructorId" className="block text-sm font-medium text-gray-700">
                  Instructor <span className="text-red-500">*</span>
                </label>
                <select
                  id="instructorId"
                  name="instructorId"
                  value={values.instructorId || ''}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={`mt-1 block w-full rounded-md border text-gray-900 bg-white ${
                    errors.instructorId && touched.instructorId
                      ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                      : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
                  } py-2 px-3 shadow-sm focus:ring focus:ring-opacity-50`}
                >
                  <option value="">Select an instructor</option>
                  {instructors.map((instructor) => (
                    <option key={instructor.id} value={instructor.id}>
                      {instructor.name} ({instructor.email})
                    </option>
                  ))}
                </select>
                {errors.instructorId && touched.instructorId && (
                  <p className="mt-1 text-sm text-red-600">{errors.instructorId}</p>
                )}
              </div>

              {/* Price & Published */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="price" className="block text-sm font-medium text-gray-700">
                    Price ($) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    id="price"
                    name="price"
                    min="0"
                    step="0.01"
                    value={values.price || 0}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className={`mt-1 block w-full rounded-md border text-gray-900 bg-white ${
                      errors.price && touched.price
                        ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                        : 'border-gray-300 focus:border-blue-500 focus:ring-blue-500'
                    } py-2 px-3 shadow-sm focus:ring focus:ring-opacity-50`}
                  />
                  {errors.price && touched.price && (
                    <p className="mt-1 text-sm text-red-600">{errors.price}</p>
                  )}
                </div>

                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="isPublished"
                    name="isPublished"
                    checked={values.isPublished || false}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <label htmlFor="isPublished" className="ml-2 block text-sm text-gray-700">
                    Publish Course
                  </label>
                </div>
              </div>

              {/* Buttons */}
              <div className="flex justify-end space-x-3 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => navigate('/courses')}
                  className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  disabled={isSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Saving...' : id ? 'Update Course' : 'Create Course'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => navigate('/courses')}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                disabled={isSubmitting}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : id ? 'Update Course' : 'Create Course'}
              </button>
            </div>
          </Form>
        )}
      </Formik>
    </div>
  );
};

export default CourseForm;
