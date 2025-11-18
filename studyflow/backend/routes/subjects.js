const express = require('express');
const { body, validationResult } = require('express-validator');
const Subject = require('../models/Subject');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/subjects
// @desc    Get all subjects for the authenticated user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const subjects = await Subject.find({ user: req.user._id })
      .sort({ createdAt: -1 });

    // Add progress percentage to each subject
    const subjectsWithProgress = subjects.map(subject => ({
      ...subject.toObject(),
      progress_percentage: subject.getProgressPercentage()
    }));

    res.json(subjectsWithProgress);
  } catch (error) {
    console.error('Get subjects error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/subjects/:id
// @desc    Get a single subject
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const subject = await Subject.findOne({ 
      _id: req.params.id, 
      user: req.user._id 
    });

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    res.json({
      ...subject.toObject(),
      progress_percentage: subject.getProgressPercentage()
    });
  } catch (error) {
    console.error('Get subject error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/subjects
// @desc    Create a new subject
// @access  Private
router.post('/', [
  auth,
  body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Subject name must be between 1 and 100 characters'),
  body('target_hours').isFloat({ min: 0.5, max: 1000 }).withMessage('Target hours must be between 0.5 and 1000'),
  body('color').optional().matches(/^#[0-9A-F]{6}$/i).withMessage('Please enter a valid hex color')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, target_hours, color } = req.body;

    // Check if subject with same name already exists for this user
    const existingSubject = await Subject.findOne({ 
      name: name.toLowerCase(), 
      user: req.user._id 
    });

    if (existingSubject) {
      return res.status(400).json({ message: 'Subject with this name already exists' });
    }

    const subject = new Subject({
      name,
      user: req.user._id,
      target_hours: parseFloat(target_hours),
      color: color || '#3B82F6'
    });

    await subject.save();

    res.status(201).json({
      message: 'Subject created successfully',
      subject: {
        ...subject.toObject(),
        progress_percentage: subject.getProgressPercentage()
      }
    });
  } catch (error) {
    console.error('Create subject error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/subjects/:id
// @desc    Update a subject
// @access  Private
router.put('/:id', [
  auth,
  body('name').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Subject name must be between 1 and 100 characters'),
  body('target_hours').optional().isFloat({ min: 0.5, max: 1000 }).withMessage('Target hours must be between 0.5 and 1000'),
  body('color').optional().matches(/^#[0-9A-F]{6}$/i).withMessage('Please enter a valid hex color')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, target_hours, color } = req.body;

    const subject = await Subject.findOne({ 
      _id: req.params.id, 
      user: req.user._id 
    });

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    // Check if name is being updated and if it already exists
    if (name && name.toLowerCase() !== subject.name.toLowerCase()) {
      const existingSubject = await Subject.findOne({ 
        name: name.toLowerCase(), 
        user: req.user._id 
      });

      if (existingSubject) {
        return res.status(400).json({ message: 'Subject with this name already exists' });
      }
    }

    // Update fields
    if (name) subject.name = name;
    if (target_hours) subject.target_hours = parseFloat(target_hours);
    if (color) subject.color = color;

    await subject.save();

    res.json({
      message: 'Subject updated successfully',
      subject: {
        ...subject.toObject(),
        progress_percentage: subject.getProgressPercentage()
      }
    });
  } catch (error) {
    console.error('Update subject error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/subjects/:id
// @desc    Delete a subject
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const subject = await Subject.findOne({ 
      _id: req.params.id, 
      user: req.user._id 
    });

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    await Subject.findByIdAndDelete(req.params.id);

    res.json({ message: 'Subject deleted successfully' });
  } catch (error) {
    console.error('Delete subject error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/subjects/:id/resources
// @desc    Add a resource to a subject
// @access  Private
router.post('/:id/resources', [
  auth,
  body('title').trim().isLength({ min: 1, max: 100 }).withMessage('Resource title is required'),
  body('url').optional().isURL().withMessage('Please enter a valid URL'),
  body('type').isIn(['link', 'file', 'note']).withMessage('Invalid resource type')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const subject = await Subject.findOne({ 
      _id: req.params.id, 
      user: req.user._id 
    });

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    const { title, url, type } = req.body;

    subject.resources.push({
      title,
      url: url || '',
      type
    });

    await subject.save();

    res.status(201).json({
      message: 'Resource added successfully',
      subject: {
        ...subject.toObject(),
        progress_percentage: subject.getProgressPercentage()
      }
    });
  } catch (error) {
    console.error('Add resource error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/subjects/:id/resources/:resourceId
// @desc    Remove a resource from a subject
// @access  Private
router.delete('/:id/resources/:resourceId', auth, async (req, res) => {
  try {
    const subject = await Subject.findOne({ 
      _id: req.params.id, 
      user: req.user._id 
    });

    if (!subject) {
      return res.status(404).json({ message: 'Subject not found' });
    }

    subject.resources = subject.resources.filter(
      resource => resource._id.toString() !== req.params.resourceId
    );

    await subject.save();

    res.json({ message: 'Resource removed successfully' });
  } catch (error) {
    console.error('Remove resource error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;