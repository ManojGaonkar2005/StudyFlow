const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  subject: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  duration_minutes: {
    type: Number,
    required: [true, 'Duration is required'],
    min: [1, 'Duration must be at least 1 minute'],
    max: [480, 'Duration cannot exceed 8 hours']
  },
  focus_score: {
    type: Number,
    required: [true, 'Focus score is required'],
    min: [1, 'Focus score must be at least 1'],
    max: [10, 'Focus score cannot exceed 10']
  },
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot exceed 1000 characters']
  },
  start_time: {
    type: Date,
    default: Date.now
  },
  end_time: {
    type: Date
  },
  session_type: {
    type: String,
    enum: ['pomodoro', 'custom'],
    default: 'custom'
  },
  is_completed: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Set end_time before saving
sessionSchema.pre('save', function(next) {
  if (this.is_completed && !this.end_time) {
    this.end_time = new Date(this.start_time.getTime() + (this.duration_minutes * 60000));
  }
  next();
});

// Get session date (without time)
sessionSchema.methods.getSessionDate = function() {
  return new Date(this.start_time.getFullYear(), this.start_time.getMonth(), this.start_time.getDate());
};

module.exports = mongoose.model('Session', sessionSchema);