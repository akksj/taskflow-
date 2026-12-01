const mongoose = require('mongoose');

const boardSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Board title is required'],
      trim: true,
      minlength: [2, 'Title must be at least 2 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    members: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        role: { type: String, enum: ['admin', 'member'], default: 'member' },
      },
    ],
    inviteToken: {
      type: String,
      unique: true,
      sparse: true,
    },
    coverColor: {
      type: String,
      default: '#6366f1',
    },
  },
  { timestamps: true }
);

// Index for faster queries
boardSchema.index({ owner: 1 });
boardSchema.index({ 'members.user': 1 });

// Virtual for member count
boardSchema.virtual('memberCount').get(function () {
  return this.members.length + 1; // +1 for owner
});

module.exports = mongoose.model('Board', boardSchema);
