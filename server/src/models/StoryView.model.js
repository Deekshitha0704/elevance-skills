const mongoose = require('mongoose');

const storyViewSchema = new mongoose.Schema({
  storyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Story', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  viewedAt: { type: Date, default: Date.now },
}, { timestamps: true });

// Unique view per user per story
storyViewSchema.index({ storyId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('StoryView', storyViewSchema);
