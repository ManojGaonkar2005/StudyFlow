import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { statsAPI, achievementsAPI } from '../services/api';
import { FiBook, FiClock, FiAward, FiTrendingUp, FiCalendar, FiTarget } from 'react-icons/fi';
import { Line, Doughnut, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import LoadingSpinner from '../components/LoadingSpinner';
import ProgressBar from '../components/ProgressBar';
import XPBar from '../components/XPBar';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend);

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newAchievements, setNewAchievements] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statsResponse, achievementsResponse] = await Promise.all([
        statsAPI.getAll(),
        achievementsAPI.getAll()
      ]);

      setStats(statsResponse.data);
      setAchievements(achievementsResponse.data);

      // Check for new achievements
      const checkResponse = await achievementsAPI.checkAchievements();
      if (checkResponse.data.newlyUnlocked.length > 0) {
        setNewAchievements(checkResponse.data.newlyUnlocked);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">No data available. Start studying to see your progress!</p>
      </div>
    );
  }

  // Prepare chart data
  const weeklyChartData = {
    labels: stats.weekly.map(day => day.day),
    datasets: [
      {
        label: 'Study Minutes',
        data: stats.weekly.map(day => day.minutes),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const subjectChartData = {
    labels: stats.subjects.map(subject => subject.name),
    datasets: [
      {
        data: stats.subjects.map(subject => subject.totalMinutes),
        backgroundColor: stats.subjects.map(subject => subject.color),
        borderWidth: 0,
      },
    ],
  };

  const focusChartData = {
    labels: stats.focusTrends.slice(-7).map(trend => trend.date),
    datasets: [
      {
        label: 'Focus Score',
        data: stats.focusTrends.slice(-7).map(trend => trend.focusScore),
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(0, 0, 0, 0.1)',
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-primary-600 to-blue-600 rounded-lg p-6 text-white">
        <h1 className="text-2xl font-bold mb-2">Welcome back, {user?.name}!</h1>
        <p className="text-primary-100">
          Ready to continue your learning journey? Let's make today productive!
        </p>
      </div>

      {/* Achievement Notifications */}
      {newAchievements.length > 0 && (
        <div className="bg-gradient-to-r from-yellow-400 to-orange-500 rounded-lg p-4 text-white animate-bounce-in">
          <div className="flex items-center">
            <span className="text-2xl mr-3">🎉</span>
            <div>
              <h3 className="font-bold">New Achievement Unlocked!</h3>
              <p className="text-sm opacity-90">
                {newAchievements[0].title} - {newAchievements[0].description}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card-hover">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-primary-100 text-primary-600">
              <FiClock className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Hours</p>
              <p className="text-2xl font-bold text-gray-900">
                {Math.floor(stats.totalMinutes / 60)}
              </p>
            </div>
          </div>
        </div>

        <div className="card-hover">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-orange-100 text-orange-600">
              <FiAward className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Current Streak</p>
              <p className="text-2xl font-bold text-gray-900">{stats.streak} days</p>
            </div>
          </div>
        </div>

        <div className="card-hover">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <FiBook className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Subjects</p>
              <p className="text-2xl font-bold text-gray-900">{stats.subjectCount}</p>
            </div>
          </div>
        </div>

        <div className="card-hover">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100 text-purple-600">
              <FiTarget className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Level</p>
              <p className="text-2xl font-bold text-gray-900">{stats.level}</p>
            </div>
          </div>
        </div>
      </div>

      {/* XP Progress */}
      <div className="card">
        <XPBar
          currentXP={stats.xp}
          nextLevelXP={stats.nextLevelXp}
          level={stats.level}
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Progress Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Weekly Study Activity</h3>
          <div className="h-64">
            <Line data={weeklyChartData} options={chartOptions} />
          </div>
        </div>

        {/* Subject Distribution */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Time by Subject</h3>
          <div className="h-64">
            <Doughnut
              data={subjectChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'bottom',
                  },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Subject Progress */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Subject Progress</h3>
        <div className="space-y-4">
          {stats.subjects.map((subject, index) => (
            <div key={index} className="flex items-center space-x-4">
              <div
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: subject.color }}
              />
              <div className="flex-1">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm font-medium text-gray-900">{subject.name}</span>
                  <span className="text-sm text-gray-600">
                    {Math.floor(subject.totalMinutes / 60)}h {subject.totalMinutes % 60}m
                  </span>
                </div>
                <ProgressBar
                  progress={subject.progress}
                  color={subject.progress >= 100 ? 'success' : 'primary'}
                  height="h-2"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Achievements & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Achievements */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Achievements</h3>
          <div className="space-y-3">
            {achievements
              .filter(achievement => achievement.unlocked)
              .slice(0, 5)
              .map((achievement, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                  <span className="text-2xl">{achievement.icon}</span>
                  <div>
                    <p className="font-medium text-gray-900">{achievement.title}</p>
                    <p className="text-sm text-gray-600">{achievement.description}</p>
                  </div>
                </div>
              ))}
            {achievements.filter(achievement => achievement.unlocked).length === 0 && (
              <p className="text-gray-600 text-center py-4">
                No achievements unlocked yet. Keep studying to earn your first badge!
              </p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <a
              href="/sessions"
              className="block w-full text-left p-4 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors"
            >
              <div className="flex items-center">
                <FiClock className="w-5 h-5 text-primary-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Start Study Session</p>
                  <p className="text-sm text-gray-600">Begin a focused study session</p>
                </div>
              </div>
            </a>
            <a
              href="/subjects"
              className="block w-full text-left p-4 bg-green-50 rounded-lg hover:bg-green-100 transition-colors"
            >
              <div className="flex items-center">
                <FiBook className="w-5 h-5 text-green-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">Manage Subjects</p>
                  <p className="text-sm text-gray-600">Add or update your subjects</p>
                </div>
              </div>
            </a>
            <a
              href="/analytics"
              className="block w-full text-left p-4 bg-purple-50 rounded-lg hover:bg-purple-100 transition-colors"
            >
              <div className="flex items-center">
                <FiTrendingUp className="w-5 h-5 text-purple-600 mr-3" />
                <div>
                  <p className="font-medium text-gray-900">View Analytics</p>
                  <p className="text-sm text-gray-600">Deep dive into your progress</p>
                </div>
              </div>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;