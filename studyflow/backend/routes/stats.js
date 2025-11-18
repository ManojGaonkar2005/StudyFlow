const express = require('express');
const Session = require('../models/Session');
const Subject = require('../models/Subject');
const User = require('../models/User');
const auth = require('../middleware/auth');
const moment = require('moment');

const router = express.Router();

// @route   GET /api/stats
// @desc    Get comprehensive user statistics
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const subjects = await Subject.find({ user: req.user._id });
    const sessions = await Session.find({ user: req.user._id });

    // Calculate weekly data (last 7 days)
    const weeklyData = [];
    for (let i = 6; i >= 0; i--) {
      const date = moment().subtract(i, 'days');
      const startOfDay = date.clone().startOf('day');
      const endOfDay = date.clone().endOf('day');

      const daySessions = sessions.filter(session => 
        moment(session.start_time).isBetween(startOfDay, endOfDay, null, '[]')
      );

      const totalMinutes = daySessions.reduce((sum, session) => sum + session.duration_minutes, 0);
      
      weeklyData.push({
        date: date.format('YYYY-MM-DD'),
        day: date.format('ddd'),
        minutes: totalMinutes,
        sessions: daySessions.length
      });
    }

    // Subject breakdown
    const subjectBreakdown = subjects.map(subject => {
      const subjectSessions = sessions.filter(session => 
        session.subject.toString() === subject._id.toString()
      );
      
      return {
        name: subject.name,
        totalMinutes: subject.total_minutes_studied,
        sessions: subject.sessions_count,
        progress: subject.getProgressPercentage(),
        color: subject.color
      };
    });

    // Calculate focus score trends
    const focusTrends = sessions
      .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
      .slice(-20) // Last 20 sessions
      .map(session => ({
        date: moment(session.start_time).format('MM/DD'),
        focusScore: session.focus_score
      }));

    // Calculate achievements/badges
    const badges = [
      { id: 'total_hours', name: 'Total Hours', value: Math.floor(user.total_study_minutes / 60), icon: '⏰' },
      { id: 'current_streak', name: 'Current Streak', value: user.streak, icon: '🔥' },
      { id: 'best_streak', name: 'Best Streak', value: user.bestStreak, icon: '⭐' },
      { id: 'total_sessions', name: 'Total Sessions', value: sessions.length, icon: '📚' },
      { id: 'level', name: 'Level', value: user.level, icon: '🎓' },
      { id: 'subjects', name: 'Subjects', value: subjects.length, icon: '📖' }
    ];

    // Calculate level progression
    const currentLevel = user.calculateLevel();
    const nextLevelXp = user.getNextLevelXp();
    const xpForCurrentLevel = (currentLevel - 1) * 6000;
    const xpProgress = user.xp - xpForCurrentLevel;
    const xpNeeded = nextLevelXp - xpForCurrentLevel;

    res.json({
      totalMinutes: user.total_study_minutes,
      subjectCount: subjects.length,
      sessionCount: sessions.length,
      streak: user.streak,
      bestStreak: user.bestStreak,
      xp: user.xp,
      level: currentLevel,
      nextLevelXp: nextLevelXp,
      xpProgress: xpProgress,
      xpNeeded: xpNeeded,
      weekly: weeklyData,
      subjects: subjectBreakdown,
      badges: badges,
      focusTrends: focusTrends,
      averageFocusScore: sessions.length > 0 
        ? sessions.reduce((sum, session) => sum + session.focus_score, 0) / sessions.length 
        : 0
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/stats/weekly
// @desc    Get weekly study statistics
// @access  Private
router.get('/weekly', auth, async (req, res) => {
  try {
    const sessions = await Session.find({ 
      user: req.user._id,
      start_time: {
        $gte: moment().subtract(7, 'days').startOf('day').toDate()
      }
    });

    const weeklyStats = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = moment().subtract(i, 'days');
      const dayName = date.format('ddd');
      const dayDate = date.format('YYYY-MM-DD');
      
      const daySessions = sessions.filter(session => 
        moment(session.start_time).isSame(date, 'day')
      );
      
      const totalMinutes = daySessions.reduce((sum, session) => sum + session.duration_minutes, 0);
      const totalSessions = daySessions.length;
      const averageFocus = totalSessions > 0 
        ? daySessions.reduce((sum, session) => sum + session.focus_score, 0) / totalSessions 
        : 0;

      weeklyStats.push({
        day: dayName,
        date: dayDate,
        minutes: totalMinutes,
        sessions: totalSessions,
        averageFocus: Math.round(averageFocus * 10) / 10
      });
    }

    res.json(weeklyStats);
  } catch (error) {
    console.error('Get weekly stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/stats/monthly
// @desc    Get monthly study statistics
// @access  Private
router.get('/monthly', auth, async (req, res) => {
  try {
    const sessions = await Session.find({ 
      user: req.user._id,
      start_time: {
        $gte: moment().subtract(30, 'days').startOf('day').toDate()
      }
    });

    const monthlyStats = [];
    
    for (let i = 29; i >= 0; i--) {
      const date = moment().subtract(i, 'days');
      const dayName = date.format('DD');
      const dayDate = date.format('YYYY-MM-DD');
      
      const daySessions = sessions.filter(session => 
        moment(session.start_time).isSame(date, 'day')
      );
      
      const totalMinutes = daySessions.reduce((sum, session) => sum + session.duration_minutes, 0);

      monthlyStats.push({
        day: dayName,
        date: dayDate,
        minutes: totalMinutes,
        sessions: daySessions.length
      });
    }

    res.json(monthlyStats);
  } catch (error) {
    console.error('Get monthly stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/stats/subjects
// @desc    Get subject-based statistics
// @access  Private
router.get('/subjects', auth, async (req, res) => {
  try {
    const subjects = await Subject.find({ user: req.user._id });
    const sessions = await Session.find({ user: req.user._id });

    const subjectStats = subjects.map(subject => {
      const subjectSessions = sessions.filter(session => 
        session.subject.toString() === subject._id.toString()
      );

      const totalMinutes = subjectSessions.reduce((sum, session) => sum + session.duration_minutes, 0);
      const averageFocus = subjectSessions.length > 0 
        ? subjectSessions.reduce((sum, session) => sum + session.focus_score, 0) / subjectSessions.length 
        : 0;

      return {
        id: subject._id,
        name: subject.name,
        color: subject.color,
        targetHours: subject.target_hours,
        totalMinutes: totalMinutes,
        sessions: subjectSessions.length,
        progress: subject.getProgressPercentage(),
        averageFocus: Math.round(averageFocus * 10) / 10,
        lastStudied: subjectSessions.length > 0 
          ? Math.max(...subjectSessions.map(s => new Date(s.start_time)))
          : null
      };
    });

    res.json(subjectStats);
  } catch (error) {
    console.error('Get subject stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/stats/productivity
// @desc    Get productivity insights
// @access  Private
router.get('/productivity', auth, async (req, res) => {
  try {
    const sessions = await Session.find({ 
      user: req.user._id,
      start_time: {
        $gte: moment().subtract(30, 'days').startOf('day').toDate()
      }
    });

    if (sessions.length === 0) {
      return res.json({
        bestStudyTime: null,
        averageSessionLength: 0,
        averageFocusScore: 0,
        mostProductiveDay: null,
        focusScoreTrend: [],
        sessionLengthTrend: []
      });
    }

    // Best study time (hour with most sessions)
    const hourStats = {};
    sessions.forEach(session => {
      const hour = new Date(session.start_time).getHours();
      hourStats[hour] = (hourStats[hour] || 0) + session.duration_minutes;
    });
    
    const bestStudyTime = Object.keys(hourStats).reduce((a, b) => 
      hourStats[a] > hourStats[b] ? a : b
    );

    // Most productive day of week
    const dayStats = {};
    sessions.forEach(session => {
      const day = new Date(session.start_time).getDay();
      dayStats[day] = (dayStats[day] || 0) + session.duration_minutes;
    });
    
    const mostProductiveDay = Object.keys(dayStats).reduce((a, b) => 
      dayStats[a] > dayStats[b] ? a : b
    );

    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    // Calculate trends
    const focusScoreTrend = sessions
      .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
      .slice(-14)
      .map(session => ({
        date: moment(session.start_time).format('MM/DD'),
        focusScore: session.focus_score
      }));

    const sessionLengthTrend = sessions
      .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))
      .slice(-14)
      .map(session => ({
        date: moment(session.start_time).format('MM/DD'),
        duration: session.duration_minutes
      }));

    res.json({
      bestStudyTime: parseInt(bestStudyTime),
      averageSessionLength: Math.round(sessions.reduce((sum, s) => sum + s.duration_minutes, 0) / sessions.length),
      averageFocusScore: Math.round(sessions.reduce((sum, s) => sum + s.focus_score, 0) / sessions.length * 10) / 10,
      mostProductiveDay: dayNames[mostProductiveDay],
      focusScoreTrend,
      sessionLengthTrend
    });
  } catch (error) {
    console.error('Get productivity stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;