const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');
const Board = require('../models/Board');
const Column = require('../models/Column');
const Task = require('../models/Task');

// @route   GET /api/boards
// @access  Private
const getBoards = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const boards = await Board.find({
      $or: [{ owner: userId }, { 'members.user': userId }],
    })
      .populate('owner', 'name avatar email')
      .populate('members.user', 'name avatar email')
      .sort({ createdAt: -1 });

    // Add task counts for each board
    const boardsWithCounts = await Promise.all(
      boards.map(async (board) => {
        const taskCount = await Task.countDocuments({ boardId: board._id });
        const completedCount = await Task.countDocuments({
          boardId: board._id,
          columnId: { $in: await Column.find({ boardId: board._id, title: /completed/i }).select('_id') },
        });
        return {
          ...board.toJSON(),
          taskCount,
          completedCount,
        };
      })
    );

    res.status(200).json({ success: true, data: { boards: boardsWithCounts } });
  } catch (err) {
    next(err);
  }
};

// @route   POST /api/boards
// @access  Private
const createBoard = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { title, description, coverColor } = req.body;

    const board = await Board.create(
      [
        {
          title,
          description,
          owner: req.user._id,
          coverColor: coverColor || '#6366f1',
          inviteToken: uuidv4(),
        },
      ],
      { session }
    );

    // Create default columns
    const defaultColumns = ['To Do', 'In Progress', 'Review', 'Completed'];
    const columns = await Column.insertMany(
      defaultColumns.map((title, index) => ({
        title,
        boardId: board[0]._id,
        position: index,
      })),
      { session }
    );

    await session.commitTransaction();

    const populatedBoard = await Board.findById(board[0]._id)
      .populate('owner', 'name avatar email')
      .populate('members.user', 'name avatar email');

    res.status(201).json({
      success: true,
      message: 'Board created successfully',
      data: { board: populatedBoard, columns },
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// @route   GET /api/boards/:id
// @access  Private (member or owner)
const getBoard = async (req, res, next) => {
  try {
    const board = await Board.findById(req.params.id)
      .populate('owner', 'name avatar email')
      .populate('members.user', 'name avatar email');

    if (!board) {
      return res.status(404).json({ success: false, message: 'Board not found' });
    }

    // Check access
    const userId = req.user._id.toString();
    const isOwner = board.owner._id.toString() === userId;
    const isMember = board.members.some((m) => m.user._id.toString() === userId);

    if (!isOwner && !isMember) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    // Fetch columns and tasks
    const columns = await Column.find({ boardId: board._id }).sort({ position: 1 });
    const tasks = await Task.find({ boardId: board._id })
      .populate('assignedTo', 'name avatar email')
      .populate('createdBy', 'name avatar')
      .sort({ position: 1 });

    res.status(200).json({
      success: true,
      data: { board, columns, tasks },
    });
  } catch (err) {
    next(err);
  }
};

// @route   PUT /api/boards/:id
// @access  Private (owner only)
const updateBoard = async (req, res, next) => {
  try {
    const { title, description, coverColor } = req.body;
    const board = await Board.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      { title, description, coverColor },
      { new: true, runValidators: true }
    )
      .populate('owner', 'name avatar email')
      .populate('members.user', 'name avatar email');

    if (!board) {
      return res.status(404).json({ success: false, message: 'Board not found or not authorized' });
    }

    res.status(200).json({ success: true, data: { board } });
  } catch (err) {
    next(err);
  }
};

// @route   DELETE /api/boards/:id
// @access  Private (owner only)
const deleteBoard = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const board = await Board.findOneAndDelete(
      { _id: req.params.id, owner: req.user._id },
      { session }
    );

    if (!board) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Board not found or not authorized' });
    }

    // Cascade delete columns and tasks
    await Column.deleteMany({ boardId: req.params.id }, { session });
    await Task.deleteMany({ boardId: req.params.id }, { session });

    await session.commitTransaction();
    res.status(200).json({ success: true, message: 'Board deleted successfully' });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// @route   POST /api/boards/:id/members
// @access  Private (owner)
const addMember = async (req, res, next) => {
  try {
    const { email } = req.body;
    const User = require('../models/User');
    const userToAdd = await User.findOne({ email });

    if (!userToAdd) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const board = await Board.findById(req.params.id);
    if (board.owner.toString() === userToAdd._id.toString()) {
      return res.status(400).json({ success: false, message: 'User is already the owner' });
    }

    const alreadyMember = board.members.some(
      (m) => m.user.toString() === userToAdd._id.toString()
    );
    if (alreadyMember) {
      return res.status(400).json({ success: false, message: 'User is already a member' });
    }

    board.members.push({ user: userToAdd._id, role: 'member' });
    await board.save();

    const updatedBoard = await Board.findById(board._id)
      .populate('owner', 'name avatar email')
      .populate('members.user', 'name avatar email');

    res.status(200).json({ success: true, data: { board: updatedBoard } });
  } catch (err) {
    next(err);
  }
};

// @route   POST /api/boards/join/:token
// @access  Private
const joinByToken = async (req, res, next) => {
  try {
    const board = await Board.findOne({ inviteToken: req.params.token });
    if (!board) {
      return res.status(404).json({ success: false, message: 'Invalid invite link' });
    }

    const userId = req.user._id.toString();
    if (board.owner.toString() === userId) {
      return res.status(200).json({
        success: true,
        message: 'You are the owner of this board',
        data: { boardId: board._id, alreadyMember: true },
      });
    }

    const alreadyMember = board.members.some((m) => m.user.toString() === userId);
    if (alreadyMember) {
      return res.status(200).json({
        success: true,
        message: 'You are already a member of this board',
        data: { boardId: board._id, alreadyMember: true },
      });
    }

    board.members.push({ user: req.user._id, role: 'member' });
    await board.save();

    res.status(200).json({ success: true, message: 'Joined board successfully', data: { boardId: board._id } });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/boards/:id/stats
// @access  Private
const getBoardStats = async (req, res, next) => {
  try {
    const boardId = req.params.id;
    const columns = await Column.find({ boardId });
    const tasks = await Task.find({ boardId });

    const completedColumn = columns.find((c) => /completed/i.test(c.title));
    const completedTasks = completedColumn
      ? tasks.filter((t) => t.columnId.toString() === completedColumn._id.toString()).length
      : 0;

    res.status(200).json({
      success: true,
      data: {
        totalTasks: tasks.length,
        completedTasks,
        pendingTasks: tasks.length - completedTasks,
        columnCount: columns.length,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getBoards,
  createBoard,
  getBoard,
  updateBoard,
  deleteBoard,
  addMember,
  joinByToken,
  getBoardStats,
};
