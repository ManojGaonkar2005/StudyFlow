const express = require('express');
const Achievement = require('../models/Achievement');
const User = require('../models/User');
const Session = require('../models/Session');
const Subject = require('../models/Subject');
const auth = require('../middleware/auth');
const { predefinedAchievements } = require('../models/Achievement');

const router = express.Router();

// Initialize predefined achievements
const initializeAchievements = async () => {
  try {
    for (const achievementData of predefinedAchievements) {
      const existing = await Achievement.findOne({ title: achievementData.title });
      if (!existing) {
        await Achievement.create(achievementData);
      }
    }
  } catch (error) {
    console.error('Error initializing achievements:', error);
  }
};

// Initialize achievements on server start
initializeAchievements();

// @route   GET /api/achievements
// @desc    Get all achievements
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const achievements = await Achievement.find().sort({ order: 1 });
    const user = await User.findById(req.user._id).populate('unlockedAchievements.achievement');

    const achievementsWithStatus = achievements.map(achievement => {
      const isUnlocked = user.unlockedAchievements.some(
        ua => ua.achievement._id.toString() === achievement._id.toString()
      );

      return {
        ...achievement.toObject(),
        unlocked: isUnlocked,
        unlockedAt: isUnlocked 
          ? user.unlockedAchievements.find(ua => 
              ua.achievement._id.toString() === achievement._id.toString()
            )?.unlockedAt
          : null
      };
    });

    res.json(achievementsWithStatus);
  } catch (error) {
    console.error('Get achievements error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/achievements/unlocked
// @desc    Get user's unlocked achievements
// @access  Private
router.get('/unlocked', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('unlockedAchievements.achievement');
    
    const unlockedAchievements = user.unlockedAchievements.map(ua => ({
      ...ua.achievement.toObject(),
      unlockedAt: ua.unlockedAt
    }));

    res.json(unlockedAchievements);
  } catch (error) {
    console.error('Get unlocked achievements error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/achievements/check
// @desc    Check and unlock new achievements
// @access  Private
router.post('/check', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const sessions = await Session.find({ user: req.user._id });
    const subjects = await Subject.find({ user: req.user._id });

    // Calculate current stats
    const totalHours = Math.floor(user.total_study_minutes / 60);
    const currentStreak = user.streak;
    const bestStreak = user.bestStreak;
    const totalSessions = sessions.length;
    const averageFocusScore = sessions.length > 0 
      ? sessions.reduce((sum, session) => sum + session.focus_score, 0) / sessions.length 
      : 0;

    // Get all achievements
    const allAchievements = await Achievement.find();
    
    const newlyUnlocked = [];

    for (const achievement of allAchievements) {
      // Skip if already unlocked
      const alreadyUnlocked = user.unlockedAchievements.some(
        ua => ua.achievement.toString() === achievement._id.toString()
      );
      
      if (alreadyUnlocked) continue;

      let shouldUnlock = false;

      // Check achievement conditions
      switch (achievement.type) {
        case 'hours':
          shouldUnlock = totalHours >= achievement.required_hours;
          break;
        case 'streak':
          shouldUnlock = bestStreak >= achievement.required_streak;
          break;
        case 'sessions':
          shouldUnlock = totalSessions >= achievement.required_sessions;
          break;
        case 'focus':
          shouldUnlock = averageFocusScore >= achievement.required_focus_score;
          break;
        default:
          // Custom achievements can be added here
          break;
      }

      if (shouldUnlock) {
        user.unlockedAchievements.push({
          achievement: achievement._id,
          unlockedAt: new Date()
        });

        // Award XP for achievement
        user.xp += achievement.xp_reward;
        user.level = user.calculateLevel();

        newlyUnlocked.push({
          ...achievement.toObject(),
          unlockedAt: new Date()
        });
      }
    }

    if (newlyUnlocked.length > 0) {
      await user.save();
    }

    res.json({
      newlyUnlocked,
      totalUnlocked: user.unlockedAchievements.length,
      xpEarned: newlyUnlocked.reduce((sum, achievement) => sum + achievement.xp_reward, 0)
    });
  } catch (error) {
    console.error('Check achievements error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/achievements/progress
// @desc    Get progress towards next achievements
// @access  Private
router.get('/progress', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const sessions = await Session.find({ user: req.user._id });
    
    const totalHours = Math.floor(user.total_study_minutes / 60);
    const currentStreak = user.streak;
    const totalSessions = sessions.length;
    const averageFocusScore = sessions.length > 0 
      ? sessions.reduce((sum, session) => sum + session.focus_score, 0) / sessions.length 
      : 0;

    const allAchievements = await Achievement.find().sort({ order: 1 });
    const userAchievements = await User.findById(req.user._id).populate('unlockedAchievements.achievement');
    
    const unlockedIds = userAchievements.unlockedAchievements.map(ua => 
      ua.achievement._id.toString()
    );

    const progressData = [];

    for (const achievement of allAchievements) {
      if (unlockedIds.includes(achievement._id.toString())) continue;

      let currentProgress = 0;
      let target = 0;
      let progressPercentage = 0;

      switch (achievement.type) {
        case 'hours':
          currentProgress = totalHours;
          target = achievement.required_hours;
          progressPercentage = Math.min((currentProgress / target) * 100, 100);
          break;
        case 'streak':
          currentProgress = currentStreak;
          target = achievement.required_streak;
          progressPercentage = Math.min((currentProgress / target) * 100, 100);
          break;
        case 'sessions':
          currentProgress = totalSessions;
          target = achievement.required_sessions;
          progressPercentage = Math.min((currentProgress / target) * 100, 100);
          break;
        case 'focus':
          currentProgress = Math.round(averageFocusScore * 10) / 10;
          target = achievement.required_focus_score;
          progressPercentage = Math.min((currentProgress / target) * 100, 100);
          break;
      }

      if (target > 0) {
        progressData.push({
          ...achievement.toObject(),
          currentProgress,
          target,
          progressPercentage: Math.round(progressPercentage * 10) / 10
        });
      }
    }

    res.json(progressData);
  } catch (error) {
    console.error('Get achievement progress error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;