import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { getUnreadCount, extractUnreadCount } from '../services/notificationService';
import AnimatedDropdown from './animations/AnimatedDropdown';
import { DURATION, EASE } from './animations/animationVariants';
import { Menu, Bell, User, LogOut, ChevronDown } from 'lucide-react';

const Navbar = ({ sidebarOpen, setSidebarOpen }) => {
  const { user, logout } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const userMenuTriggerRef = useRef(null);

  const fetchNotificationCount = useCallback(async () => {
    if (!user) return;
    try {
      const response = await getUnreadCount();
      setNotificationCount(extractUnreadCount(response));
    } catch (error) {
      console.error('Error fetching notification count:', error);
    }
  }, [user]);

  useEffect(() => {
    fetchNotificationCount();
    const interval = setInterval(fetchNotificationCount, 30000);
    window.addEventListener('notifications-updated', fetchNotificationCount);
    return () => {
      clearInterval(interval);
      window.removeEventListener('notifications-updated', fetchNotificationCount);
    };
  }, [fetchNotificationCount]);

  return (
    <nav className="fixed top-0 left-0 right-0 h-16 bg-white/95 backdrop-blur-sm border-b border-gray-200 z-20">
      <div className="flex items-center justify-between h-full px-4">
        {/* Left side */}
        <div className="flex items-center space-x-4">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            transition={{ duration: DURATION.fast, ease: EASE }}
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <Menu className="w-6 h-6 text-gray-700" />
          </motion.button>
          <Link to="/" className="flex items-center space-x-2 group">
            <motion.div
              whileHover={{ scale: 1.05 }}
              transition={{ duration: DURATION.fast, ease: EASE }}
              className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center shadow-sm"
            >
              <span className="text-white font-bold">IH</span>
            </motion.div>
            <span className="text-xl font-bold text-gray-900">IssueHub</span>
          </Link>
        </div>

        {/* Right side */}
        <div className="flex items-center space-x-3">
          {/* Notifications */}
          <Link
            to="/notifications"
            aria-label="Notifications"
            className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors group"
          >
            <motion.div
              animate={notificationCount > 0 ? { rotate: [0, -10, 10, -6, 6, 0] } : { rotate: 0 }}
              transition={{ duration: 0.55, ease: EASE }}
              key={notificationCount}
            >
              <Bell className="w-6 h-6 text-gray-700 group-hover:text-primary-600 transition-colors" />
            </motion.div>
            <AnimatePresence>
              {notificationCount > 0 && (
                <motion.span
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ duration: DURATION.fast, ease: EASE }}
                  className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white text-xs font-semibold rounded-full flex items-center justify-center shadow-sm"
                >
                  {notificationCount > 9 ? '9+' : notificationCount}
                </motion.span>
              )}
            </AnimatePresence>
          </Link>

          {/* User menu */}
          <div className="relative">
            <motion.button
              ref={userMenuTriggerRef}
              whileTap={{ scale: 0.98 }}
              onClick={() => setShowDropdown(!showDropdown)}
              className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center overflow-hidden">
                {user?.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    className="w-8 h-8 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-5 h-5 text-primary-600" />
                )}
              </div>
              <div className="text-left hidden md:block">
                <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                <p className="text-xs text-gray-500 capitalize">
                  {user?.role?.toLowerCase().replace('_', ' ')}
                </p>
              </div>
              <ChevronDown
                className={`w-4 h-4 text-gray-500 hidden md:block transition-transform duration-200 ${
                  showDropdown ? 'rotate-180' : ''
                }`}
              />
            </motion.button>

            {/* Dropdown menu */}
            <AnimatedDropdown
              isOpen={showDropdown}
              onClose={() => setShowDropdown(false)}
              triggerRef={userMenuTriggerRef}
              className="w-48"
            >
              <Link
                to="/profile"
                className="flex items-center space-x-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                onClick={() => setShowDropdown(false)}
              >
                <User className="w-4 h-4" />
                <span>Profile</span>
              </Link>
              <button
                onClick={() => {
                  setShowDropdown(false);
                  logout();
                }}
                className="flex items-center space-x-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </AnimatedDropdown>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
