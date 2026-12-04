import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { TRANSITION } from './animations/animationVariants';
import {
  LayoutDashboard,
  FileText,
  PlusCircle,
  Users,
  Building2,
  MapPin,
  FolderKanban,
  BarChart3,
  Bell,
  User,
  History,
  ShieldAlert,
  Settings,
} from 'lucide-react';

const Sidebar = ({ isOpen }) => {
  const { user } = useAuth();
  const location = useLocation();

  const getMenuItems = () => {
    const baseItems = [
      {
        icon: Bell,
        label: 'Notifications',
        path: '/notifications',
      },
      {
        icon: User,
        label: 'Profile',
        path: '/profile',
      },
    ];

    const reporterMenu = (prefix) => [
      { icon: LayoutDashboard, label: 'Dashboard', path: `${prefix}/dashboard` },
      { icon: PlusCircle, label: 'Create Issue', path: `${prefix}/create-issue` },
      { icon: FileText, label: 'My Issues', path: `${prefix}/my-issues` },
    ];

    const supervisorMenu = (prefix) => [
      { icon: LayoutDashboard, label: 'Dashboard', path: `${prefix}/dashboard` },
      { icon: FileText, label: 'All Issues', path: `${prefix}/issues` },
      { icon: Users, label: 'Users', path: `${prefix}/users` },
      { icon: Users, label: 'Technicians', path: `${prefix}/technicians` },
      { icon: Building2, label: 'Departments', path: `${prefix}/departments` },
      { icon: MapPin, label: 'Buildings', path: `${prefix}/buildings` },
      { icon: FolderKanban, label: 'Categories', path: `${prefix}/categories` },
      { icon: BarChart3, label: 'Reports', path: `${prefix}/reports` },
    ];

    const roleMenus = {
      STUDENT: reporterMenu('/student'),
      FACULTY: reporterMenu('/faculty'),
      EMPLOYEE: reporterMenu('/employee'),
      DEPARTMENT_HEAD: [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/department/dashboard' },
        { icon: FileText, label: 'Department Issues', path: '/department/issues' },
        { icon: Users, label: 'Technicians', path: '/department/technicians' },
        { icon: BarChart3, label: 'Reports', path: '/department/reports' },
      ],
      MANAGER: supervisorMenu('/manager'),
      TECHNICIAN: [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/technician/dashboard' },
        { icon: FileText, label: 'Assigned Issues', path: '/technician/issues' },
        { icon: History, label: 'Work History', path: '/technician/work-history' },
      ],
      ADMIN: [
        ...supervisorMenu('/admin'),
        { icon: ShieldAlert, label: 'Audit Logs', path: '/admin/audit-logs' },
        { icon: Settings, label: 'SLA & Settings', path: '/admin/settings' },
      ],
      SUPER_ADMIN: [
        { icon: LayoutDashboard, label: 'Super Admin', path: '/super-admin/dashboard' },
        { icon: FileText, label: 'All Issues', path: '/super-admin/issues' },
        { icon: Users, label: 'Users & Roles', path: '/super-admin/users' },
        { icon: Users, label: 'Technicians', path: '/super-admin/technicians' },
        { icon: Building2, label: 'Departments', path: '/super-admin/departments' },
        { icon: MapPin, label: 'Buildings', path: '/super-admin/buildings' },
        { icon: FolderKanban, label: 'Categories', path: '/super-admin/categories' },
        { icon: BarChart3, label: 'Reports', path: '/super-admin/reports' },
        { icon: ShieldAlert, label: 'Audit Logs', path: '/super-admin/audit-logs' },
        { icon: Settings, label: 'System Settings', path: '/super-admin/settings' },
      ],
    };

    return [...(roleMenus[user?.role] || []), ...baseItems];
  };

  const menuItems = getMenuItems();

  return (
    <aside
      className={`fixed left-0 top-16 h-[calc(100vh-4rem)] bg-white border-r border-gray-200 transition-all duration-300 ease-out z-10 ${
        isOpen ? 'w-64 opacity-100 translate-x-0' : 'w-0 opacity-0 -translate-x-4 pointer-events-none'
      } overflow-y-auto overflow-x-hidden`}
    >
      <nav className="p-4 space-y-1">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={`relative flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors duration-150 ${
                isActive
                  ? 'text-primary-700 font-medium'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="sidebar-active-pill"
                  transition={TRANSITION.spring}
                  className="absolute inset-0 bg-primary-50 rounded-lg -z-10 border border-primary-100/80"
                />
              )}
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;
