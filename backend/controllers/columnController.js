const mongoose = require('mongoose');
const Column = require('../models/Column');
const Task = require('../models/Task');
const { verifyBoardMembership } = require('../middleware/boardAccess');

// @route   POST /api/boards/:id/columns
// @access  Private
const createColumn = async (req, res, next) => {
  try {
    const { title, color } = req.body;
    const boardId = req.params.id;

    // Get max position
    const lastColumn = await Column.findOne({ boardId }).sort({ position: -1 });
    const position = lastColumn ? lastColumn.position + 1 : 0;

    const column = await Column.create({ title, boardId, position, color });

    const io = req.app.get('io');
    if (io) {
      io.to(boardId).emit('column:created', { column });
    }

    res.status(201).json({ success: true, data: { column } });
  } catch (err) {
    next(err);
  }
};

// @route   PUT /api/columns/:id
// @access  Private
const updateColumn = async (req, res, next) => {
  try {
    const { title, color } = req.body;
    const existing = await Column.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Column not found' });
    }

    const access = await verifyBoardMembership(existing.boardId, req.user._id);
    if (access.error) {
      return res.status(access.status).json({ success: false, message: access.error });
    }

    const updates = {};
    if (title !== undefined) updates.title = title;
    if (color !== undefined) updates.color = color;

    const column = await Column.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    const io = req.app.get('io');
    if (io) {
      io.to(column.boardId.toString()).emit('column:updated', { column });
    }

    res.status(200).json({ success: true, data: { column } });
  } catch (err) {
    next(err);
  }
};

// @route   DELETE /api/columns/:id
// @access  Private
const deleteColumn = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const column = await Column.findById(req.params.id).session(session);
    if (!column) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Column not found' });
    }

    const access = await verifyBoardMembership(column.boardId, req.user._id);
    if (access.error) {
      await session.abortTransaction();
      return res.status(access.status).json({ success: false, message: access.error });
    }

    // Delete all tasks in this column and the column atomically
    await Task.deleteMany({ columnId: column._id }, { session });
    await column.deleteOne({ session });

    await session.commitTransaction();

    const io = req.app.get('io');
    if (io) {
      io.to(column.boardId.toString()).emit('column:deleted', { columnId: column._id });
    }

    res.status(200).json({ success: true, message: 'Column deleted successfully' });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// @route   PATCH /api/columns/reorder
// @access  Private
const reorderColumns = async (req, res, next) => {
  try {
    const { columns, boardId } = req.body; // Array of { id, position }
    if (boardId) {
      const access = await verifyBoardMembership(boardId, req.user._id);
      if (access.error) {
        return res.status(access.status).json({ success: false, message: access.error });
      }
    }

    await Promise.all(
      columns.map(({ id, position }) => Column.findByIdAndUpdate(id, { position }))
    );

    const io = req.app.get('io');
    if (io && boardId) {
      io.to(boardId).emit('column:reordered', { columns });
    }

    res.status(200).json({ success: true, message: 'Columns reordered' });
  } catch (err) {
    next(err);
  }
};

module.exports = { createColumn, updateColumn, deleteColumn, reorderColumns };
