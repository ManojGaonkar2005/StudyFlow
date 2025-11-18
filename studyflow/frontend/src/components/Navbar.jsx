import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiMenu, FiUser, FiLogOut, FiSettings } from 'react-icons/fi';
import { toast } from 'react-toastify';

const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            {/* Mobile menu button */}
            <button
              onClick={onToggleSidebar}
              className="lg:hidden p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-500"
            >
              <FiMenu className="h-6 w-6" />
            </button>

            {/* Logo */}
            <Link to="/dashboard" className="ml-4 lg:ml-0 flex items-center">
              <div className="flex-shrink-0 flex items-center">
                <div className="w-8 h-8 bg-primary-400 rounded-lg flex items-center justify-center mr-3">
                  <span className="text-white font-bold text-lg">🌿</span>
                </div>
                <span className="text-xl font-bold text-gray-900">StudyFlow</span>
              </div>
            </Link>
          </div>

          {/* User menu */}
          <div className="flex items-center space-x-4">
            {/* XP Display */}
            {user && (
              <div className="hidden sm:flex items-center space-x-2 bg-primary-50 px-3 py-1 rounded-lg">
                <span className="text-xs font-medium text-primary-700">Level {user.level}</span>
                <div className="w-16 h-2 bg-primary-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-primary-600 rounded-full transition-all duration-300"
                    style={{ 
                      width: `${Math.min(100, (user.xp % 6000) / 60)}%` 
                    }}
                  />
                </div>
                <span className="text-xs text-primary-600">{user.xp.toLocaleString()} XP</span>
              </div>
            )}

            {/* Streak Counter */}
            {user && user.streak > 0 && (
              <div className="hidden sm:flex items-center space-x-1 bg-orange-50 px-3 py-1 rounded-lg">
                <span className="text-orange-500 text-lg">🔥</span>
                <span className="text-sm font-medium text-orange-700">{user.streak} day streak</span>
              </div>
            )}

            {/* User dropdown */}
            <div className="relative">
              <button
                className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
                onClick={(e) => {
                  const dropdown = e.currentTarget.nextElementSibling;
                  dropdown.classList.toggle('hidden');
                }}
              >
                <div className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center">
                  <FiUser className="w-4 h-4 text-white" />
                </div>
                <span className="hidden sm:block text-sm font-medium text-gray-700">
                  {user?.name || 'User'}
                </span>
              </button>

              {/* Dropdown menu */}
              <div className="hidden absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 z-50">
                <div className="py-1">
                  <Link
                    to="/profile"
                    className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    onClick={(e) => e.currentTarget.closest('.relative').querySelector('.hidden').classList.add('hidden')}
                  >
                    <FiSettings className="mr-3 h-4 w-4" />
                    Settings
                  </Link>
                  <button
                    onClick={() => {
                      handleLogout();
                      document.querySelector('.hidden').classList.add('hidden');
                    }}
                    className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                  >
                    <FiLogOut className="mr-3 h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;