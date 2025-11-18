import React, { useState, useEffect } from 'react';
import { statsAPI } from '../services/api';
import { 
  Line, 
  Bar, 
  Doughnut, 
  Radar 
} from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { 
  FiDownload, 
  FiCalendar, 
  FiTrendingUp, 
  FiTarget,
  FiClock,
  FiAward
} from 'react-icons/fi';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import LoadingSpinner from '../components/LoadingSpinner';

ChartJS.register(
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  BarElement, 
  ArcElement,
  RadialLinearScale,
  Title, 
  Tooltip, 
  Legend
);

const Analytics = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('7d');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  const fetchAnalytics = async () => {
    try {
      const [allStats, weeklyStats, subjectStats, productivityStats] = await Promise.all([
        statsAPI.getAll(),
        statsAPI.getWeekly(),
        statsAPI.getSubjects(),
        statsAPI.getProductivity()
      ]);

      setAnalytics({
        all: allStats.data,
        weekly: weeklyStats.data,
        subjects: subjectStats.data,
        productivity: productivityStats.data
      });
    } catch (error) {
      console.error('Error fetching analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportToPDF = async () => {
    setExporting(true);
    try {
      const element = document.getElementById('analytics-content');
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [canvas.width, canvas.height]
      });
      
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save('studyflow-analytics.pdf');
      
      toast.success('Analytics exported successfully!');
    } catch (error) {
      console.error('Error exporting PDF:', error);
      toast.error('Failed to export PDF');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner size="large" />;
  }

  if (!analytics) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">No analytics data available.</p>
      </div>
    );
  }

  // Chart configurations
  const weeklyChartData = {
    labels: analytics.weekly.map(day => day.day),
    datasets: [
      {
        label: 'Study Minutes',
        data: analytics.weekly.map(day => day.minutes),
        borderColor: 'rgb(59, 130, 246)',
        backgroundColor: 'rgba(59, 130, 246, 0.1)',
        tension: 0.4,
        fill: true,
      },
      {
        label: 'Sessions',
        data: analytics.weekly.map(day => day.sessions),
        borderColor: 'rgb(16, 185, 129)',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.4,
        fill: true,
        yAxisID: 'y1',
      },
    ],
  };

  const subjectChartData = {
    labels: analytics.subjects.map(subject => subject.name),
    datasets: [
      {
        data: analytics.subjects.map(subject => subject.totalMinutes),
        backgroundColor: analytics.subjects.map(subject => subject.color),
        borderWidth: 0,
      },
    ],
  };

  const focusTrendData = {
    labels: analytics.all.focusTrends.map(trend => trend.date),
    datasets: [
      {
        label: 'Focus Score',
        data: analytics.all.focusTrends.map(trend => trend.focusScore),
        borderColor: 'rgb(245, 158, 11)',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const productivityRadarData = {
    labels: ['Morning', 'Afternoon', 'Evening', 'Night'],
    datasets: [
      {
        label: 'Productivity',
        data: [
          analytics.productivity.bestStudyTime >= 6 && analytics.productivity.bestStudyTime < 12 ? 10 : 5,
          analytics.productivity.bestStudyTime >= 12 && analytics.productivity.bestStudyTime < 18 ? 10 : 5,
          analytics.productivity.bestStudyTime >= 18 && analytics.productivity.bestStudyTime < 22 ? 10 : 5,
          analytics.productivity.bestStudyTime >= 22 || analytics.productivity.bestStudyTime < 6 ? 10 : 5,
        ],
        borderColor: 'rgb(139, 92, 246)',
        backgroundColor: 'rgba(139, 92, 246, 0.2)',
        pointBackgroundColor: 'rgb(139, 92, 246)',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: 'rgb(139, 92, 246)',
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

  const multiAxisOptions = {
    ...chartOptions,
    scales: {
      ...chartOptions.scales,
      y1: {
        type: 'linear',
        display: true,
        position: 'right',
        beginAtZero: true,
        grid: {
          drawOnChartArea: false,
        },
      },
    },
  };

  const radarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
    },
    scales: {
      r: {
        beginAtZero: true,
        max: 10,
        ticks: {
          stepSize: 2,
        },
      },
    },
  };

  return (
    <div id="analytics-content" className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
          <p className="text-gray-600">Deep insights into your learning patterns</p>
        </div>
        <button
          onClick={exportToPDF}
          disabled={exporting}
          className="btn-primary flex items-center space-x-2"
        >
          {exporting ? (
            <div className="spinner w-4 h-4"></div>
          ) : (
            <FiDownload className="w-4 h-4" />
          )}
          <span>Export PDF</span>
        </button>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card-hover">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 text-blue-600">
              <FiClock className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Study Time</p>
              <p className="text-2xl font-bold text-gray-900">
                {Math.floor(analytics.all.totalMinutes / 60)}h {analytics.all.totalMinutes % 60}m
              </p>
            </div>
          </div>
        </div>

        <div className="card-hover">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <FiTrendingUp className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Average Focus</p>
              <p className="text-2xl font-bold text-gray-900">
                {analytics.all.averageFocusScore.toFixed(1)}/10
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
              <p className="text-2xl font-bold text-gray-900">{analytics.all.streak} days</p>
            </div>
          </div>
        </div>

        <div className="card-hover">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-purple-100 text-purple-600">
              <FiTarget className="w-6 h-6" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Best Study Time</p>
              <p className="text-2xl font-bold text-gray-900">
                {analytics.productivity.bestStudyTime || 'N/A'}:00
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Activity */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Weekly Activity</h3>
          <div className="h-64">
            <Line data={weeklyChartData} options={multiAxisOptions} />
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

        {/* Focus Score Trend */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Focus Score Trend</h3>
          <div className="h-64">
            <Line data={focusTrendData} options={chartOptions} />
          </div>
        </div>

        {/* Productivity Radar */}
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Productivity by Time</h3>
          <div className="h-64">
            <Radar data={productivityRadarData} options={radarOptions} />
          </div>
        </div>
      </div>

      {/* Subject Performance */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-6">Subject Performance</h3>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Subject
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Time Studied
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Target
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Progress
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Avg Focus
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Sessions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {analytics.subjects.map((subject) => (
                <tr key={subject.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div
                        className="w-3 h-3 rounded-full mr-3"
                        style={{ backgroundColor: subject.color }}
                      />
                      <span className="text-sm font-medium text-gray-900">{subject.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {Math.floor(subject.totalMinutes / 60)}h {subject.totalMinutes % 60}m
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {subject.targetHours}h
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="w-16 bg-gray-200 rounded-full h-2 mr-2">
                        <div
                          className="bg-primary-600 h-2 rounded-full"
                          style={{ width: `${Math.min(100, subject.progress)}%` }}
                        />
                      </div>
                      <span className="text-sm text-gray-900">{Math.round(subject.progress)}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {subject.averageFocus}/10
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {subject.sessions}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Productivity Insights</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <div>
                <p className="font-medium text-blue-900">Best Study Time</p>
                <p className="text-sm text-blue-700">Your most productive hours</p>
              </div>
              <span className="text-2xl font-bold text-blue-600">
                {analytics.productivity.bestStudyTime || 'N/A'}:00
              </span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
              <div>
                <p className="font-medium text-green-900">Average Session</p>
                <p className="text-sm text-green-700">Your typical study duration</p>
              </div>
              <span className="text-2xl font-bold text-green-600">
                {analytics.productivity.averageSessionLength} min
              </span>
            </div>
            
            <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
              <div>
                <p className="font-medium text-purple-900">Most Productive Day</p>
                <p className="text-sm text-purple-700">Your best day of the week</p>
              </div>
              <span className="text-lg font-bold text-purple-600">
                {analytics.productivity.mostProductiveDay || 'N/A'}
              </span>
            </div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Achievement Progress</h3>
          <div className="space-y-3">
            {analytics.all.badges.slice(0, 6).map((badge, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center">
                  <span className="text-2xl mr-3">{badge.icon}</span>
                  <div>
                    <p className="font-medium text-gray-900">{badge.name}</p>
                    <p className="text-sm text-gray-600">Current value</p>
                  </div>
                </div>
                <span className="text-xl font-bold text-gray-900">{badge.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;