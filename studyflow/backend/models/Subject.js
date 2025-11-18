const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Subject name is required'],
    trim: true,
    maxlength: [100, 'Subject name cannot exceed 100 characters']
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  target_hours: {
    type: Number,
    required: [true, 'Target hours is required'],
    min: [0.5, 'Target hours must be at least 0.5'],
    max: [1000, 'Target hours cannot exceed 1000']
  },
  color: {
    type: String,
    default: '#3B82F6',
    match: [/^#[0-9A-F]{6}$/i, 'Please enter a valid hex color']
  },
  total_minutes_studied: {
    type: Number,
    default: 0
  },
  sessions_count: {
    type: Number,
    default: 0
  },
  average_focus_score: {
    type: Number,
    default: 0
  },
  is_active: {
    type: Boolean,
    default: true
  },
  resources: [{
    title: String,
    url: String,
    type: {
      type: String,
      enum: ['link', 'file', 'note'],
      default: 'link'
    }
  }]
}, {
  timestamps: true
});

// Calculate progress percentage
subjectSchema.methods.getProgressPercentage = function() {
  const targetMinutes = this.target_hours * 60;
  return Math.min((this.total_minutes_studied / targetMinutes) * 100, 100);
};

// Update average focus score
subjectSchema.methods.updateAverageFocusScore = async function() {
  const Session = mongoose.model('Session');
  const sessions = await Session.find({ subject: this._id });
  
  if (sessions.length === 0) {
    this.average_focus_score = 0;
    return;
  }
  
  const totalFocusScore = sessions.reduce((sum, session) => sum + session.focus_score, 0);
  this.average_focus_score = totalFocusScore / sessions.length;
};

module.exports = mongoose.model('Subject', subjectSchema);