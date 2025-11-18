import React from 'react';
import { FiHome, FiBookOpen, FiAward, FiCalendar, FiHelpCircle, FiSettings, FiLogOut, FiSearch, FiBell, FiMessageSquare, FiChevronRight, FiChevronDown, FiMenu } from 'react-icons/fi';

const StudentDashboard = () => {
  // Sample data
  const courses = [
    {
      title: 'Web Design: From Figma to Web',
      progress: 70,
      stats: '15 | 6 | 3',
      color: 'bg-blue-500'
    },
    {
      title: 'HTML Basics',
      progress: 50,
      stats: '15 | 6 | 3',
      color: 'bg-yellow-500'
    },
    {
      title: 'Data with Python',
      progress: 90,
      stats: '15 | 6 | 3',
      color: 'bg-green-500'
    }
  ];

  const upcomingEvents = [
    { date: '29 Sept', title: 'Practical theory', type: 'Assignments' },
    { date: '29 Sept', title: 'Practical theory I', type: 'Test' },
    { date: '29 Sept', title: 'Practical theory 2', type: 'Lessons' },
  ];

  const sidebarItems = [
    { name: 'Dashboard', icon: <FiHome className="w-5 h-5" />, active: true },
    { name: 'Courses', icon: <FiBookOpen className="w-5 h-5" />, active: false },
    { name: 'Grades', icon: <FiAward className="w-5 h-5" />, active: false },
    { name: 'Calendar', icon: <FiCalendar className="w-5 h-5" />, active: false },
    { name: 'Help', icon: <FiHelpCircle className="w-5 h-5" />, active: false },
  ];

  const bottomItems = [
    { name: 'Settings', icon: <FiSettings className="w-5 h-5" /> },
    { name: 'Logout', icon: <FiLogOut className="w-5 h-5" /> },
  ];

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-white shadow-lg z-20">
        <div className="flex items-center justify-between h-16 px-6 border-b border-gray-200">
          <div className="flex items-center">
            <div className="w-8 h-8 bg-blue-600 rounded-md flex items-center justify-center text-white font-bold">Q</div>
            <span className="ml-2 text-xl font-bold text-gray-800">Quyl<span className="text-blue-600">.</span></span>
          </div>
          <button className="md:hidden text-gray-500 focus:outline-none">
            <FiMenu className="w-6 h-6" />
          </button>
        </div>
        
        <nav className="mt-6 px-4 h-[calc(100%-4rem)] flex flex-col">
          <ul className="space-y-1">
            {sidebarItems.map((item, index) => (
              <li key={index}>
                <a 
                  href="#" 
                  className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg ${
                    item.active ? 'bg-blue-50 text-blue-600' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <span className="mr-3">{item.icon}</span>
                  {item.name}
                </a>
              </li>
            ))}
          </ul>
          
          <div className="mt-auto mb-6">
            <h3 className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">Account</h3>
            <ul className="space-y-1">
              {bottomItems.map((item, index) => (
                <li key={index}>
                  <a 
                    href="#" 
                    className="flex items-center px-4 py-3 text-sm font-medium text-gray-600 rounded-lg hover:bg-gray-100"
                  >
                    <span className="mr-3">{item.icon}</span>
                    {item.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden md:ml-64">
        {/* Top Navigation */}
        <header className="bg-white shadow-sm z-10">
          <div className="flex items-center justify-between h-16 px-6">
            <div className="flex items-center">
              <h1 className="text-lg font-bold text-gray-800">Dashboard</h1>
            </div>
            
            <div className="flex-1 max-w-2xl mx-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <FiSearch className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="text"
                  className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Search here..."
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-full">
                <FiBell className="h-5 w-5" />
              </button>
              <button className="p-2 text-gray-600 hover:bg-gray-100 rounded-full">
                <FiMessageSquare className="h-5 w-5" />
              </button>
              
              <div className="flex items-center ml-2 cursor-pointer">
                <div className="h-9 w-9 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                  DP
                </div>
                <span className="ml-2 text-sm font-medium text-gray-700 hidden md:inline">
                  Dipu Paul
                </span>
                <FiChevronDown className="ml-1 text-gray-500 hidden md:block" />
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-gray-50 p-6">
          <div className="container mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - 2/3 width on large screens */}
              <div className="lg:col-span-2 space-y-6">
                {/* Course Card */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
                    <h2 className="text-lg font-bold text-gray-900">The Name of the course</h2>
                    <button className="mt-3 sm:mt-0 inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-lg shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500">
                      Resume
                      <FiChevronRight className="ml-2 h-5 w-5" />
                    </button>
                  </div>
                  
                  <h3 className="text-sm font-semibold text-gray-700 mb-4">Status</h3>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm">
                      <div className="flex flex-col items-center">
                        <div className="relative w-20 h-20 mb-2">
                          <svg className="w-full h-full" viewBox="0 0 36 36">
                            <path
                              d="M18 2.0845
                                a 15.9155 15.9155 0 0 1 0 31.831
                                a 15.9155 15.9155 0 0 1 0 -31.831"
                              fill="none"
                              stroke="#E5E7EB"
                              strokeWidth="3"
                            />
                            <path
                              d="M18 2.0845
                                a 15.9155 15.9155 0 0 1 0 31.831
                                a 15.9155 15.9155 0 0 1 0 -31.831"
                              fill="none"
                              stroke="#3B82F6"
                              strokeWidth="3"
                              strokeDasharray="56, 100"
                            />
                            <text x="18" y="20.35" className="text-sm font-semibold text-center" textAnchor="middle" fill="#111827">56%</text>
                          </svg>
                                stroke="#E5E7EB"
                                strokeWidth="3"
                                strokeDasharray={`${item.progress}, 100`}
                                strokeLinecap="round"
                                transform="rotate(-90 18 18)"
                              />
                              <path
                                d="M18 2.0845
                                  a 15.9155 15.9155 0 0 1 0 31.831
                                  a 15.9155 15.9155 0 0 1 0 -31.831"
                                fill="none"
                                stroke={item.color}
                                strokeWidth="3"
                                strokeDasharray={`${item.progress}, 100`}
                                strokeLinecap="round"
                                transform="rotate(-90 18 18)"
                              />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                              <span className="text-xs font-bold text-gray-500">{item.progress}%</span>
                            </div>
                          </div>
                          <span className="text-lg font-bold text-gray-900">{item.completed}</span>
                          <span className="text-sm font-medium text-gray-600">{item.title}</span>
                          <span className="text-xs text-gray-400">of {item.total} completed</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* My Courses */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900">My Courses</h2>
                    <div className="mt-2 sm:mt-0">
                      <button className="px-3 py-1 text-sm font-medium text-blue-600 border-b-2 border-blue-600">Active</button>
                      <button className="px-3 py-1 text-sm font-medium text-gray-500 hover:text-gray-700">Completed</button>
                    </div>
                  </div>
                  
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead>
                        <tr>
                          <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Course Name</th>
                          <th scope="col" className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Completed</th>
                          <th scope="col" className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {courses.map((course, index) => (
                          <tr key={index} className="hover:bg-gray-50">
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div className="text-sm font-medium text-gray-900">{course.name}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="w-full bg-gray-200 rounded-full h-1.5">
                                <div 
                                  className="bg-blue-600 h-1.5 rounded-full" 
                                  style={{ width: `${course.progress}%` }}
                                ></div>
                              </div>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-right text-sm text-gray-500">
                              {course.stats}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
              
              {/* Right Column - 1/3 width on large screens */}
              <div className="space-y-6">
                {/* Calendar */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-bold text-gray-900">Status</h2>
                    <div className="flex items-center">
                      <button className="p-1 text-gray-400 hover:text-gray-600">
                        <FiChevronLeft className="h-5 w-5" />
                      </button>
                      <span className="mx-2 text-sm font-semibold text-gray-700">September</span>
                      <button className="p-1 text-gray-400 hover:text-gray-600">
                        <FiChevronRight className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 font-medium mb-2">
                    {calendarDays.map((day, i) => (
                      <div key={i} className="py-1">{day}</div>
                    ))}
                  </div>
                  
                  <div className="grid grid-cols-7 gap-1">
                    {calendarDays.map((day, i) => (
                      <div 
                        key={i} 
                        className={`h-8 w-8 flex items-center justify-center mx-auto rounded-full text-sm font-medium
                          ${activeDays.includes(day) ? 'bg-blue-600 text-white' : 'text-gray-700 hover:bg-gray-100'}
                          ${day > 30 ? 'text-gray-300' : ''}`}
                      >
                        {day > 30 ? '' : day}
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Upcoming */}
                <div className="bg-white rounded-2xl shadow-sm p-6">
                  <h2 className="text-lg font-bold text-gray-900 mb-4">Upcoming</h2>
                  <div className="space-y-4">
                    {upcomingEvents.map((event, index) => (
                      <div key={index} className="flex items-start">
                        <div className="bg-gray-50 rounded-lg p-2 text-center mr-3 min-w-[45px]">
                          <div className="text-xs font-bold text-red-500">{event.date.split(' ')[0]}</div>
                          <div className="text-sm font-bold">{event.date.split(' ')[1]}</div>
                        </div>
                        <div>
                          <h4 className="text-sm font-medium text-gray-900">{event.title}</h4>
                          <p className="text-xs text-gray-500">{event.type}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default StudentDashboard;