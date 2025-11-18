const express = require('express');
const { body, validationResult } = require('express-validator');
const Session = require('../models/Session');
const Subject = require('../models/Subject');
const User = require('../models/User');
const auth = require('../middleware/auth');
const moment = require('moment');

const router = express.Router();

// @route   GET /api/sessions
// @desc    Get all sessions for the authenticated user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, subject, startDate, endDate } = req.query;
    const query = { user: req.user._id };

    // Filter by subject
    if (subject) {
      query.subject = subject;
    }

    // Filter by date range
    if (startDate || endDate) {
      query.start_time = {};
      if (startDate) {
        query.start_time.$gte = new Date(startDate);
      }
      if (endDate) {
        query.start_time.$lte = new Date(endDate);
      }
    }

    const sessions = await Session.find(query)
      .populate('subject', 'name color')
      .sort({ start_time: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Session.countDocuments(query);

    res.json({
      sessions,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/sessions/recent
// @desc    Get recent sessions (last 10)
// @access  Private
router.get('/recent', auth, async (req, res) => {
  try {
    const sessions = await Session.find({ user: req.user._id })
      .populate('subject', 'name color')
      .sort({ start_time: -1 })
      .limit(10);

    res.json(sessions);
  } catch (error) {
    console.error('Get recent sessions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/sessions/today
// @desc    Get today's sessions
// @access  Private
router.get('/today', auth, async (req, res) => {
  try {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

    const sessions = await Session.find({
      user: req.user._id,
      start_time: {
        $gte: startOfDay,
        $lt: endOfDay
      }
    })
      .populate('subject', 'name color')
      .sort({ start_time: -1 });

    res.json(sessions);
  } catch (error) {
    console.error('Get today sessions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/sessions/:id
// @desc    Get a single session
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const session = await Session.findOne({ 
      _id: req.params.id, 
      user: req.user._id 
    })
      .populate('subject', 'name color target_hours');

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    res.json(session);
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/sessions
// @desc    Create a new study session
// @access  Private
router.post('/', [
  auth,
  body('subject').isMongoId().withMessage('Valid subject ID is required'),
  body('duration_minutes').isInt({ min: 1, max: 480 }).withMessage('Duration must be between 1 and 480 minutes'),
  body('focus_score').isInt({ min: 1, max: 10 }).withMessage('Focus score must be between 1 and 10'),
  body('notes').optional().isLength({ max: 1000 }).withMessage('Notes cannot exceed 1000 characters'),
  body('session_type').optional().isIn(['pomodoro', 'custom']).withMessage('Invalid session type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { subject, duration_minutes, focus_score, notes, session_type, start_time } = req.body;

    // Verify subject belongs to user
    const subjectDoc = await Subject.findOne({ 
      _id: subject, 
      user: req.user._id 
    });

    if (!subjectDoc) {
      return res.status(404).json({ message: 'Subject not found or does not belong to you' });
    }

    // Create session
    const session = new Session({
      user: req.user._id,
      subject,
      duration_minutes: parseInt(duration_minutes),
      focus_score: parseInt(focus_score),
      notes: notes || '',
      session_type: session_type || 'custom',
      start_time: start_time ? new Date(start_time) : new Date()
    });

    await session.save();

    // Update subject stats
    subjectDoc.total_minutes_studied += session.duration_minutes;
    subjectDoc.sessions_count += 1;
    await subjectDoc.updateAverageFocusScore();
    await subjectDoc.save();

    // Update user stats
    const user = await User.findById(req.user._id);
    user.total_study_minutes += session.duration_minutes;
    user.xp += session.duration_minutes; // 1 XP per minute
    
    // Update streak
    const today = new Date();
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    
    if (!user.lastStudyDate || user.lastStudyDate.toDateString() === yesterday.toDateString()) {
      // Continue or start streak
      if (!user.lastStudyDate || user.lastStudyDate.toDateString() !== today.toDateString()) {
        user.streak += 1;
        user.bestStreak = Math.max(user.streak, user.bestStreak);
      }
    } else if (user.lastStudyDate.toDateString() !== today.toDateString()) {
      // Reset streak if more than a day has passed
      user.streak = 1;
    }
    
    user.lastStudyDate = today;
    user.level = user.calculateLevel();
    
    await user.save();

    // Populate session with subject details
    await session.populate('subject', 'name color');

    res.status(201).json({
      message: 'Session created successfully',
      session,
      xp_earned: session.duration_minutes,
      streak: user.streak,
      level: user.level
    });
  } catch (error) {
    console.error('Create session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/sessions/:id
// @desc    Update a session
// @access  Private
router.put('/:id', [
  auth,
  body('duration_minutes').optional().isInt({ min: 1, max: 480 }).withMessage('Duration must be between 1 and 480 minutes'),
  body('focus_score').optional().isInt({ min: 1, max: 10 }).withMessage('Focus score must be between 1 and 10'),
  body('notes').optional().isLength({ max: 1000 }).withMessage('Notes cannot exceed 1000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const session = await Session.findOne({ 
      _id: req.params.id, 
      user: req.user._id 
    });

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    const oldDuration = session.duration_minutes;
    const oldFocusScore = session.focus_score;

    // Update session fields
    if (req.body.duration_minutes) session.duration_minutes = parseInt(req.body.duration_minutes);
    if (req.body.focus_score) session.focus_score = parseInt(req.body.focus_score);
    if (req.body.notes !== undefined) session.notes = req.body.notes;

    await session.save();

    // Update subject stats if duration changed
    if (req.body.duration_minutes && req.body.duration_minutes !== oldDuration) {
      const subject = await Subject.findById(session.subject);
      subject.total_minutes_studied = subject.total_minutes_studied - oldDuration + session.duration_minutes;
      await subject.updateAverageFocusScore();
      await subject.save();

      // Update user stats
      const user = await User.findById(req.user._id);
      user.total_study_minutes = user.total_study_minutes - oldDuration + session.duration_minutes;
      user.xp = user.xp - oldDuration + session.duration_minutes;
      await user.save();
    } else if (req.body.focus_score && req.body.focus_score !== oldFocusScore) {
      // Only focus score changed, update subject average
      const subject = await Subject.findById(session.subject);
      await subject.updateAverageFocusScore();
      await subject.save();
    }

    await session.populate('subject', 'name color');

    res.json({
      message: 'Session updated successfully',
      session
    });
  } catch (error) {
    console.error('Update session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/sessions/:id
// @desc    Delete a session
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const session = await Session.findOne({ 
      _id: req.params.id, 
      user: req.user._id 
    });

    if (!session) {
      return res.status(404).json({ message: 'Session not found' });
    }

    // Update subject stats
    const subject = await Subject.findById(session.subject);
    subject.total_minutes_studied -= session.duration_minutes;
    subject.sessions_count -= 1;
    await subject.updateAverageFocusScore();
    await subject.save();

    // Update user stats
    const user = await User.findById(req.user._id);
    user.total_study_minutes -= session.duration_minutes;
    user.xp -= session.duration_minutes;
    user.level = user.calculateLevel();
    await user.save();

    await Session.findByIdAndDelete(req.params.id);

    res.json({ message: 'Session deleted successfully' });
  } catch (error) {
    console.error('Delete session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;