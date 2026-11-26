const mongoose = require('mongoose');

const storyInteractionSchema = new mongoose.Schema({
  storyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Story', required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type: { type: String, enum: ['reaction', 'reply'], required: true },
  payload: { type: String }, // emoji or reply text
}, { timestamps: true });

module.exports = mongoose.model('StoryInteraction', storyInteractionSchema);
