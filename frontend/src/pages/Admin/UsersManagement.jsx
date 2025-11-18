// f:\lms\LMS-System\frontend\src\pages\Admin\UsersManagement.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Table, Button, Space, Modal, Form, Input, Select, message, Popconfirm, Tag, Badge, Card, Row, Col, DatePicker, Tooltip } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, FilterOutlined, SyncOutlined } from '@ant-design/icons';
import { useForm } from 'antd/es/form/Form';
import moment from 'moment';
import api from '../../services/api';
import { debounce } from 'lodash';

const { Option } = Select;
const { RangePicker } = DatePicker;

const roles = [
  { value: 'student', label: 'Student' },
  { value: 'instructor', label: 'Instructor' },
  { value: 'admin', label: 'Admin' }
];

const UsersManagement = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({
    current: 1,
    pageSize: 10,
    total: 0,
  });
  const [filters, setFilters] = useState({
    role: undefined,
    status: undefined,
    search: '',
    startDate: null,
    endDate: null,
  });
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form] = Form.useForm();
  const [formLoading, setFormLoading] = useState(false);

  const fetchUsers = useCallback(async (params = {}) => {
    try {
      setLoading(true);
      const { current = 1, pageSize = 10, ...restParams } = params;
      
      // Prepare query parameters
      const queryParams = {
        page: current,
        limit: pageSize,
        ...(filters.role && { role: filters.role }),
        ...(filters.status && { status: filters.status }),
        ...(filters.search && { search: filters.search }),
        ...(filters.startDate && filters.endDate && {
          startDate: moment(filters.startDate).startOf('day').toISOString(),
          endDate: moment(filters.endDate).endOf('day').toISOString()
        }),
        ...restParams
      };

      // Remove undefined values
      Object.keys(queryParams).forEach(key => 
        queryParams[key] === undefined && delete queryParams[key]
      );

      const response = await api.get('/users/all', { 
        params: queryParams
      });
      
      if (!response.data) {
        throw new Error('No data received from server');
      }

      // The backend returns { success: true, users: [...], pagination: {...} }
      const { users = [], pagination = {} } = response.data;
      
      setUsers(Array.isArray(users) ? users : []);
      setPagination(prev => ({
        ...prev,
        total: pagination.total || 0,
        pageSize: pagination.limit || pageSize,
        current: pagination.page || current,
      }));
    } catch (error) {
      console.error('Error fetching users:', error);
      message.error(error.response?.data?.message || 'Failed to fetch users');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Debounced search
  const debouncedFetchUsers = useCallback(debounce(fetchUsers, 500), [fetchUsers]);

  // Fetch users when component mounts or filters change
  useEffect(() => {
    fetchUsers({
      current: 1,
      pageSize: pagination.pageSize,
    });
  }, [filters, fetchUsers]);

  const handleTableChange = (pagination, filters, sorter) => {
    const params = {
      page: pagination.current,
      pageSize: pagination.pageSize,
      ...(sorter.field && { sortBy: sorter.field }),
      ...(sorter.order && { sortOrder: sorter.order.replace('end', '') }),
    };
    
    fetchUsers(params);
  };

  const handleSearch = (e) => {
    const value = e.target.value;
    setFilters(prev => ({
      ...prev,
      search: value,
    }));
    
    if (value.length === 0 || value.length > 2) {
      debouncedFetchUsers({
        search: value,
        page: 1,
        pageSize: pagination.pageSize,
      });
    }
  };

  const handleDateRangeChange = (dates) => {
    setFilters(prev => ({
      ...prev,
      startDate: dates ? dates[0] : null,
      endDate: dates ? dates[1] : null,
    }));
  };

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const resetFilters = () => {
    setFilters({
      role: undefined,
      status: undefined,
      search: '',
      startDate: null,
      endDate: null,
    });
  };

  const handleAddUser = () => {
    setEditingUser(null);
    form.resetFields();
    setIsModalVisible(true);
  };

  const handleEditUser = (user) => {
    setEditingUser(user);
    form.setFieldsValue({
      ...user,
      isActive: user.isActive !== false
    });
    setIsModalVisible(true);
  };

  const handleDeleteUser = async (userId) => {
    try {
      await api.delete(`/admin/users/${userId}`);
      message.success('User deleted successfully');
      
      // Check if we need to go to the previous page
      const isLastItem = users.length === 1 && pagination.current > 1;
      const newPage = isLastItem ? pagination.current - 1 : pagination.current;
      
      fetchUsers({
        page: newPage,
        pageSize: pagination.pageSize,
      });
    } catch (error) {
      console.error('Error deleting user:', error);
      message.error(error.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleStatusChange = async (userId, isActive) => {
    try {
      await api.put(`/users/${userId}`, { isActive: !isActive });
      message.success(`User ${!isActive ? 'activated' : 'deactivated'} successfully`);
      
      // Update local state for immediate UI feedback
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user._id === userId ? { ...user, isActive: !isActive } : user
        )
      );
    } catch (error) {
      console.error('Error updating user status:', error);
      message.error(error.response?.data?.message || 'Failed to update user status');
    }
  };

  const handleSubmit = async (values) => {
    try {
      setFormLoading(true);
      console.log('Submitting form with values:', values);
      
      if (editingUser) {
        // Update existing user
        console.log('Updating user with ID:', editingUser._id);
        const response = await api.put(`/users/${editingUser._id}`, {
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          phone: values.phone,
          role: values.role,
          isActive: values.isActive
        });
        console.log('Update response:', response);
        message.success('User updated successfully');
      } else {
        // Create new user
        console.log('Creating new user');
        const userData = {
          firstName: values.firstName.trim(),
          lastName: values.lastName.trim(),
          email: values.email.toLowerCase().trim(),
          password: values.password || 'DefaultPassword123!',
          role: values.role || 'student',
          isActive: values.isActive !== undefined ? values.isActive : true,
          phone: values.phone || ''
        };
        
        console.log('Sending user data:', userData);
        const response = await api.post('/users/students', userData);
        console.log('Create response:', response);
        message.success('User created successfully');
      }
      
      setIsModalVisible(false);
      fetchUsers({
        page: pagination.current,
        pageSize: pagination.pageSize,
      });
    } catch (error) {
      console.group('Error in handleSubmit');
      console.log('Error object:', error);
      console.log('Error message:', error.message);
      console.log('Response status:', error.response?.status);
      console.log('Response data:', error.response?.data);
      console.log('Response headers:', error.response?.headers);
      console.groupEnd();
      
      let errorMessage = 'Failed to save user. ';
      
      // Handle specific error cases
      if (error.response?.status === 409) {
        errorMessage = 'A user with this email already exists. Please use a different email address.';
        // Focus the email field
        setTimeout(() => {
          const emailInput = document.querySelector('input[type="email"]');
          if (emailInput) emailInput.focus();
        }, 100);
      } 
      // Handle other error cases
      else if (error.response?.data?.message) {
        errorMessage += error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage += error.response.data.error;
      } else if (error.message) {
        errorMessage += error.message;
      } else {
        errorMessage += 'An unknown error occurred. Please try again.';
      }
      
      // Show error to user
      message.error(errorMessage);
    } finally {
      setFormLoading(false);
    }
  };

  const columns = [
    {
      title: 'Name',
      key: 'name',
      sorter: true,
      render: (_, record) => `${record.firstName || ''} ${record.lastName || ''}`.trim(),
    },
    {
      title: 'Email',
      dataIndex: 'email',
      key: 'email',
      sorter: true,
    },
    {
      title: 'Role',
      dataIndex: 'role',
      key: 'role',
      filters: [
        { text: 'Student', value: 'student' },
        { text: 'Teacher', value: 'teacher' },
        { text: 'Admin', value: 'admin' },
      ],
      render: (role) => {
        const color = role === 'admin' ? 'volcano' : role === 'teacher' ? 'geekblue' : 'green';
        return (
          <Tag color={color} key={role}>
            {role ? role.charAt(0).toUpperCase() + role.slice(1) : 'N/A'}
          </Tag>
        );
      },
    },
    {
      title: 'Status',
      dataIndex: 'isActive',
      key: 'status',
      filters: [
        { text: 'Active', value: 'active' },
        { text: 'Inactive', value: 'inactive' },
      ],
      render: (isActive) => (
        <Badge
          status={isActive ? 'success' : 'error'}
          text={isActive ? 'Active' : 'Inactive'}
        />
      ),
    },
    {
      title: 'Joined Date',
      dataIndex: 'createdAt',
      key: 'createdAt',
      sorter: true,
      render: (date) => date ? moment(date).format('YYYY-MM-DD HH:mm') : 'N/A',
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (
        <Space size="middle">
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEditUser(record)}
          />
          <Popconfirm
            title="Are you sure to delete this user?"
            onConfirm={() => handleDeleteUser(record._id)}
            okText="Yes"
            cancelText="No"
          >
            <Button type="link" danger icon={<DeleteOutlined />} />
          </Popconfirm>
            <Popconfirm
              title="Are you sure you want to delete this user?"
              onConfirm={() => handleDeleteUser(record._id)}
              okText="Yes"
              cancelText="No"
              placement="left"
              okButtonProps={{ danger: true }}
            >
              <Button 
                type="text" 
                danger 
                icon={<DeleteOutlined />} 
                aria-label="Delete user"
              />
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="users-management">
      <Card
        title={
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Users Management</span>
            <div>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAddUser}
                style={{ marginRight: 8 }}
              >
                Add User
              </Button>
              <Button
                icon={<SyncOutlined />}
                onClick={() => fetchUsers({
                  page: pagination.current,
                  pageSize: pagination.pageSize,
                })}
                loading={loading}
                style={{ marginRight: 8 }}
              >
                Refresh
              </Button>
            </div>
          </div>
        }
      >
        <div className="table-filters" style={{ marginBottom: 16 }}>
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} sm={12} md={6}>
              <Input
                placeholder="Search by name or email"
                prefix={<SearchOutlined />}
                onChange={handleSearch}
                allowClear
                value={filters.search}
              />
            </Col>
            <Col xs={24} sm={12} md={4}>
              <Select
                placeholder="Filter by role"
                style={{ width: '100%' }}
                allowClear
                value={filters.role}
                onChange={(value) => handleFilterChange('role', value)}
                suffixIcon={<FilterOutlined />}
              >
                {roles.map(role => (
                  <Option key={role.value} value={role.value}>
                    {role.label}
                  </Option>
                ))}
              </Select>
            </Col>
            <Col xs={24} sm={12} md={4}>
              <Select
                placeholder="Filter by status"
                style={{ width: '100%' }}
                allowClear
                value={filters.status}
                onChange={(value) => handleFilterChange('status', value)}
                suffixIcon={<FilterOutlined />}
              >
                <Option value="active">Active</Option>
                <Option value="inactive">Inactive</Option>
              </Select>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <RangePicker
                style={{ width: '100%' }}
                value={[filters.startDate, filters.endDate]}
                onChange={handleDateRangeChange}
                format="YYYY-MM-DD"
                placeholder={['Start Date', 'End Date']}
                allowClear
              />
            </Col>
            <Col xs={24} sm={12} md={2}>
              <Button 
                onClick={resetFilters}
                style={{ width: '100%' }}
                disabled={!Object.values(filters).some(Boolean)}
              >
                Reset Filters
              </Button>
            </Col>
          </Row>
        </div>

        <Table
          columns={columns}
          dataSource={users}
          rowKey="_id"
          loading={loading}
          pagination={{
            ...pagination,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) =>
              `${range[0]}-${range[1]} of ${total} users`,
            pageSizeOptions: ['10', '20', '50', '100'],
          }}
          onChange={handleTableChange}
          scroll={{ x: 'max-content' }}
          locale={{
            emptyText: (
              <div style={{ padding: '24px' }}>
                <p>No users found</p>
                <Button 
                  type="link" 
                  onClick={() => handleAddUser()}
                  style={{ marginTop: 8 }}
                >
                  Add New User
                </Button>
              </div>
            ),
          }}
        />
      </Card>

      <Modal
        title={editingUser ? 'Edit User' : 'Add New User'}
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        destroyOnClose
        width={600}
        afterOpenChange={(open) => {
          if (open) {
            if (editingUser) {
              form.setFieldsValue({
                ...editingUser,
                isActive: editingUser.isActive !== false
              });
            } else {
              form.setFieldsValue({
                isActive: true,
                role: 'student'
              });
            }
          }
        }}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="firstName"
                label="First Name"
                rules={[
                  { 
                    required: true, 
                    message: 'Please input the first name!',
                    whitespace: true 
                  },
                  {
                    min: 2,
                    message: 'First name must be at least 2 characters!',
                  },
                ]}
              >
                <Input placeholder="First name" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="lastName"
                label="Last Name"
                rules={[
                  { 
                    required: true, 
                    message: 'Please input the last name!',
                    whitespace: true 
                  },
                  {
                    min: 2,
                    message: 'Last name must be at least 2 characters!',
                  },
                ]}
              >
                <Input placeholder="Last name" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="email"
            label="Email"
            rules={[
              { 
                required: true, 
                message: 'Please input the email!',
                whitespace: true 
              },
              { 
                type: 'email', 
                message: 'Please enter a valid email!' 
              },
            ]}
          >
            <Input 
              placeholder="Email address" 
              disabled={!!editingUser}
              suffix={
                editingUser && (
                  <Tooltip title="Email cannot be changed">
                    <InfoCircleOutlined style={{ color: 'rgba(0,0,0,.45)' }} />
                  </Tooltip>
                )
              }
            />
          </Form.Item>

          <Form.Item
            name="phone"
            label="Phone Number"
            rules={[
              {
                pattern: /^[0-9\-\+\(\)\s]{10,20}$/,
                message: 'Please enter a valid phone number!',
              },
            ]}
          >
            <Input placeholder="+1 (555) 123-4567" />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="role"
                label="Role"
                rules={[{ 
                  required: true, 
                  message: 'Please select a role!' 
                }]}
              >
                <Select 
                  placeholder="Select role"
                  disabled={editingUser?.role === 'admin'}
                >
                  {roles.map(role => (
                    <Option key={role.value} value={role.value}>
                      {role.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="isActive"
                label="Status"
                valuePropName="checked"
              >
                <Select>
                  <Option value={true}>Active</Option>
                  <Option value={false}>Inactive</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          {!editingUser && (
            <Form.Item
              name="password"
              label="Password"
              rules={[
                { 
                  required: true, 
                  message: 'Please input the password!' 
                },
                { 
                  min: 8, 
                  message: 'Password must be at least 8 characters!' 
                },
                {
                  pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
                  message: 'Password must contain at least one uppercase letter, one lowercase letter, one number and one special character!',
                },
              ]}
              hasFeedback
            >
              <Input.Password 
                placeholder="Create a strong password" 
                visibilityToggle={true}
              />
            </Form.Item>
          )}

          <Form.Item style={{ marginTop: 32, marginBottom: 0 }}>
            <Space>
              <Button 
                type="primary" 
                htmlType="submit" 
                loading={formLoading}
                disabled={formLoading}
              >
                {editingUser ? 'Update User' : 'Create User'}
              </Button>
              <Button 
                onClick={() => setIsModalVisible(false)}
                disabled={formLoading}
              >
                Cancel
              </Button>
              {editingUser && (
                <span style={{ marginLeft: 16, color: '#8c8c8c' }}>
                  Last updated: {moment(editingUser.updatedAt).fromNow()}
                </span>
              )}
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UsersManagement;