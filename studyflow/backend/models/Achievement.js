const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Achievement title is required'],
    unique: true,
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Achievement description is required']
  },
  icon: {
    type: String,
    default: '🏆'
  },
  type: {
    type: String,
    enum: ['hours', 'streak', 'sessions', 'focus', 'custom'],
    required: true
  },
  required_hours: {
    type: Number,
    default: 0
  },
  required_streak: {
    type: Number,
    default: 0
  },
  required_sessions: {
    type: Number,
    default: 0
  },
  required_focus_score: {
    type: Number,
    default: 0
  },
  xp_reward: {
    type: Number,
    default: 100
  },
  rarity: {
    type: String,
    enum: ['common', 'rare', 'epic', 'legendary'],
    default: 'common'
  },
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

// Predefined achievements
const predefinedAchievements = [
  // Hours-based achievements
  { title: 'First Steps', description: 'Complete your first hour of studying', type: 'hours', required_hours: 1, icon: '🌱', rarity: 'common', xp_reward: 50, order: 1 },
  { title: 'Dedicated Learner', description: 'Study for 5 hours total', type: 'hours', required_hours: 5, icon: '📚', rarity: 'common', xp_reward: 100, order: 2 },
  { title: 'Knowledge Seeker', description: 'Study for 10 hours total', type: 'hours', required_hours: 10, icon: '🧠', rarity: 'common', xp_reward: 200, order: 3 },
  { title: 'Study Enthusiast', description: 'Study for 25 hours total', type: 'hours', required_hours: 25, icon: '⭐', rarity: 'rare', xp_reward: 500, order: 4 },
  { title: 'Learning Master', description: 'Study for 50 hours total', type: 'hours', required_hours: 50, icon: '🎓', rarity: 'epic', xp_reward: 1000, order: 5 },
  { title: 'Scholar', description: 'Study for 100 hours total', type: 'hours', required_hours: 100, icon: '🏛️', rarity: 'legendary', xp_reward: 2500, order: 6 },
  
  // Streak-based achievements
  { title: 'Getting Started', description: 'Maintain a 3-day study streak', type: 'streak', required_streak: 3, icon: '🔥', rarity: 'common', xp_reward: 150, order: 7 },
  { title: 'Consistent Learner', description: 'Maintain a 7-day study streak', type: 'streak', required_streak: 7, icon: '🔥', rarity: 'rare', xp_reward: 300, order: 8 },
  { title: 'Weekly Warrior', description: 'Maintain a 14-day study streak', type: 'streak', required_streak: 14, icon: '⚡', rarity: 'epic', xp_reward: 750, order: 9 },
  { title: 'Monthly Master', description: 'Maintain a 30-day study streak', type: 'streak', required_streak: 30, icon: '🏆', rarity: 'legendary', xp_reward: 2000, order: 10 },
  
  // Session-based achievements
  { title: 'First Session', description: 'Complete your first study session', type: 'sessions', required_sessions: 1, icon: '▶️', rarity: 'common', xp_reward: 25, order: 11 },
  { title: 'Session Starter', description: 'Complete 10 study sessions', type: 'sessions', required_sessions: 10, icon: '🎯', rarity: 'common', xp_reward: 150, order: 12 },
  { title: 'Session Pro', description: 'Complete 50 study sessions', type: 'sessions', required_sessions: 50, icon: '💪', rarity: 'rare', xp_reward: 400, order: 13 },
  { title: 'Session Legend', description: 'Complete 100 study sessions', type: 'sessions', required_sessions: 100, icon: '👑', rarity: 'epic', xp_reward: 1000, order: 14 },
  
  // Focus-based achievements
  { title: 'Focused Mind', description: 'Achieve an average focus score of 8+ in a session', type: 'focus', required_focus_score: 8, icon: '🧘', rarity: 'common', xp_reward: 100, order: 15 },
  { title: 'Laser Focus', description: 'Achieve an average focus score of 9+ across all sessions', type: 'focus', required_focus_score: 9, icon: '🎯', rarity: 'rare', xp_reward: 300, order: 16 },
  { title: 'Zen Master', description: 'Achieve a perfect focus score of 10', type: 'focus', required_focus_score: 10, icon: '☯️', rarity: 'legendary', xp_reward: 500, order: 17 }
];

module.exports = mongoose.model('Achievement', achievementSchema);
module.exports.predefinedAchievements = predefinedAchievements;