// f:\lms\LMS-System\frontend\src\components\UserForm.jsx
import React, { useEffect } from 'react';
import { Form, Input, Select, Button, Row, Col, Switch } from 'antd';
import { UserOutlined, MailOutlined, PhoneOutlined, LockOutlined } from '@ant-design/icons';

const { Option } = Select;

const UserForm = ({ form, onFinish, initialValues, isEditing }) => {
  useEffect(() => {
    if (initialValues) {
      form.setFieldsValue({
        ...initialValues,
        confirm: initialValues.password,
      });
    }
  }, [initialValues, form]);

  const validatePassword = ({ getFieldValue }) => ({
    validator(_, value) {
      if (!value || getFieldValue('password') === value) {
        return Promise.resolve();
      }
      return Promise.reject(new Error('The two passwords do not match!'));
    },
  });

  return (
    <Form
      form={form}
      name="userForm"
      onFinish={onFinish}
      layout="vertical"
      initialValues={{
        role: 'student',
        isActive: true,
      }}
    >
      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="firstName"
            label="First Name"
            rules={[{ required: true, message: 'Please input first name!' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="First Name" />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="lastName"
            label="Last Name"
            rules={[{ required: true, message: 'Please input last name!' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Last Name" />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item
        name="email"
        label="Email"
        rules={[
          { required: true, message: 'Please input email!' },
          { type: 'email', message: 'Please enter a valid email!' },
        ]}
      >
        <Input prefix={<MailOutlined />} placeholder="Email" />
      </Form.Item>

      <Form.Item
        name="phone"
        label="Phone Number"
        rules={[
          { pattern: /^[0-9+\-() ]+$/, message: 'Please enter a valid phone number' },
        ]}
      >
        <Input prefix={<PhoneOutlined />} placeholder="Phone Number" />
      </Form.Item>

      {!isEditing && (
        <>
          <Form.Item
            name="password"
            label="Password"
            rules={[{ required: !isEditing, message: 'Please input password!' }]}
            hasFeedback
          >
            <Input.Password 
              prefix={<LockOutlined />} 
              placeholder="Password" 
            />
          </Form.Item>

          <Form.Item
            name="confirm"
            label="Confirm Password"
            dependencies={['password']}
            hasFeedback
            rules={[
              { required: !isEditing, message: 'Please confirm password!' },
              validatePassword,
            ]}
          >
            <Input.Password 
              prefix={<LockOutlined />} 
              placeholder="Confirm Password" 
            />
          </Form.Item>
        </>
      )}

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="role"
            label="Role"
            rules={[{ required: true, message: 'Please select a role!' }]}
          >
            <Select placeholder="Select a role">
              <Option value="admin">Admin</Option>
              <Option value="instructor">Instructor</Option>
              <Option value="student">Student</Option>
            </Select>
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="isActive"
            label="Status"
            valuePropName="checked"
          >
            <Switch
              checkedChildren="Active"
              unCheckedChildren="Inactive"
              defaultChecked
            />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item style={{ textAlign: 'right', marginTop: 24 }}>
        <Button onClick={() => form.resetFields()} style={{ marginRight: 8 }}>
          Reset
        </Button>
        <Button type="primary" htmlType="submit">
          {isEditing ? 'Update' : 'Create'} User
        </Button>
      </Form.Item>
    </Form>
  );
};

export default UserForm;