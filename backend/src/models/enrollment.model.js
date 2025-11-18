const mongoose = require('mongoose');
const { Schema } = mongoose;

const enrollmentSchema = new Schema({
  student: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  course: {
    type: Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  status: {
    type: String,
    enum: ['enrolled', 'completed', 'dropped', 'pending'],
    default: 'enrolled'
  },
  enrolledAt: {
    type: Date,
    default: Date.now
  },
  completedAt: Date,
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  lastAccessed: {
    type: Date,
    default: Date.now
  },
  // Additional fields for tracking progress, grades, etc.
  grades: [{
    assessment: {
      type: Schema.Types.ObjectId,
      ref: 'Assessment'
    },
    score: Number,
    maxScore: Number,
    submittedAt: Date,
    feedback: String
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Prevent duplicate enrollments
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });

// Add a method to check if enrollment is active
enrollmentSchema.methods.isActive = function() {
  return this.status === 'enrolled';
};

// Add a method to update progress
enrollmentSchema.methods.updateProgress = function(progress) {
  this.progress = Math.min(100, Math.max(0, progress));
  if (this.progress === 100) {
    this.status = 'completed';
    this.completedAt = new Date();
  }
  return this.save();
};

const Enrollment = mongoose.model('Enrollment', enrollmentSchema);

module.exports = Enrollment;