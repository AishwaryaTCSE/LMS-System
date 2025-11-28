import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Dashboard as DashboardIcon,
  School as CoursesIcon,
  Assignment as AssignmentIcon,
  Quiz as QuizIcon,
  Grade as GradeIcon,
  Message as MessageIcon,
  Person as ProfileIcon,
  Settings as SettingsIcon,
  Logout as LogoutIcon,
  ExpandMore as ExpandMoreIcon,
  ChevronRight as ChevronRightIcon
} from '@mui/icons-material';

const menuItems = [
  {
    text: 'Dashboard',
    icon: <DashboardIcon className="w-5 h-5" />,
    path: '/student/dashboard',
  },
  {
    text: 'My Courses',
    icon: <CoursesIcon className="w-5 h-5" />,
    path: '/student/courses',
    subItems: [
      { text: 'All Courses', path: '/student/courses/all' },
      { text: 'My Learning', path: '/student/learning' },
    ]
  },
  {
    text: 'Assignments',
    icon: <AssignmentIcon className="w-5 h-5" />,
    path: '/student/assignments',
  },
  {
    text: 'Quizzes',
    icon: <QuizIcon className="w-5 h-5" />,
    path: '/student/quizzes',
  },
  {
    text: 'Gradebook',
    icon: <GradeIcon className="w-5 h-5" />,
    path: '/student/gradebook',
  },
  {
    text: 'Messages',
    icon: <MessageIcon className="w-5 h-5" />,
    path: '/student/messages',
  }
];

const StudentSidebar = ({ onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [expanded, setExpanded] = React.useState({});

  const handleClick = (text) => {
    setExpanded(prev => ({ ...prev, [text]: !prev[text] }));
  };

  const isActive = (path) => {
    return location.pathname.startsWith(path);
  };

  return (
    <div className="w-64 h-screen bg-blue-900 text-white flex flex-col">
      {/* Logo */}
      <div className="p-6 flex items-center">
        <img
          src="/logo.png"
          alt="Logo"
          className="h-10 w-10 mr-3 rounded-full bg-white p-1"
        />
        <h2 className="text-xl font-bold">LMS</h2>
      </div>

      {/* User Profile */}
      <div className="px-6 py-3 flex items-center mb-3">
        <div className="w-10 h-10 rounded-full border-2 border-white mr-3 overflow-hidden">
          <img
            src="/avatar.png"
            alt="Student"
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <p className="text-sm font-semibold">John Doe</p>
          <p className="text-xs opacity-80">Student</p>
        </div>
      </div>

      <div className="border-t border-white/10 mb-1"></div>

      {/* Menu Items */}
      <div className="flex-1 overflow-y-auto py-1">
        {menuItems.map((item) => (
          <div key={item.text}>
            <div
              onClick={() => {
                if (item.subItems) {
                  handleClick(item.text);
                } else {
                  navigate(item.path);
                  onClose?.();
                }
              }}
              className={`
                flex items-center w-full py-2 px-6 cursor-pointer
                ${isActive(item.path) ? 'bg-blue-800' : 'hover:bg-blue-800/50'}
              `}
            >
              <div className="w-10 flex-shrink-0 flex items-center justify-center">
                {item.icon}
              </div>
              <span className="text-sm font-medium flex-1">{item.text}</span>
              {item.subItems && (
                expanded[item.text] 
                  ? <ExpandMoreIcon className="w-5 h-5 opacity-70" />
                  : <ChevronRightIcon className="w-5 h-5 opacity-70" />
              )}
            </div>

            {item.subItems && expanded[item.text] && (
              <div className="overflow-hidden">
                {item.subItems.map((subItem) => (
                  <div
                    key={subItem.text}
                    onClick={() => {
                      navigate(subItem.path);
                      onClose?.();
                    }}
                    className={`
                      pl-16 pr-6 py-1.5 text-sm cursor-pointer
                      ${isActive(subItem.path) ? 'bg-blue-800 font-medium' : 'hover:bg-blue-800/30'}
                    `}
                  >
                    <span className="relative">
                      {isActive(subItem.path) && (
                        <span className="absolute -left-4 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-white rounded-full"></span>
                      )}
                      {subItem.text}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Bottom Menu Items */}
      <div className="pb-2">
        <div className="border-t border-white/10 my-1"></div>
        
        <div
          onClick={() => {
            navigate('/student/profile');
            onClose?.();
          }}
          className={`
            flex items-center w-full py-2 px-6 cursor-pointer
            ${isActive('/student/profile') ? 'bg-blue-800' : 'hover:bg-blue-800/50'}
          `}
        >
          <div className="w-10 flex-shrink-0 flex items-center justify-center">
            <ProfileIcon className="w-5 h-5" />
          </div>
          <span className="text-sm font-medium">Profile</span>
        </div>

        <div
          onClick={() => {
            navigate('/student/settings');
            onClose?.();
          }}
          className={`
            flex items-center w-full py-2 px-6 cursor-pointer
            ${isActive('/student/settings') ? 'bg-blue-800' : 'hover:bg-blue-800/50'}
          `}
        >
          <div className="w-10 flex-shrink-0 flex items-center justify-center">
            <SettingsIcon className="w-5 h-5" />
          </div>
          <span className="text-sm font-medium">Settings</span>
        </div>
      </div>

      {/* Logout */}
      <div className="p-2 border-t border-white/10">
        <div
          onClick={() => {
            localStorage.removeItem('token');
            navigate('/login');
          }}
          className="flex items-center w-full py-2 px-4 cursor-pointer text-red-400 hover:bg-red-500/10 rounded-r-full"
        >
          <div className="w-10 flex-shrink-0 flex items-center justify-center">
            <LogoutIcon className="w-5 h-5" />
          </div>
          <span className="text-sm font-medium">Logout</span>
        </div>
      </div>
    </div>
  );
};

export default StudentSidebar;