const mongoose = require('mongoose');
const Task = require('../models/Task');
const Column = require('../models/Column');
const Board = require('../models/Board');
const { verifyBoardMembership } = require('../middleware/boardAccess');

// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const { title, description, boardId, columnId, priority, labels, dueDate, assignedTo } =
      req.body;

    const access = await verifyBoardMembership(boardId, req.user._id);
    if (access.error) {
      return res.status(access.status).json({ success: false, message: access.error });
    }

    const column = await Column.findOne({ _id: columnId, boardId });
    if (!column) {
      return res.status(404).json({ success: false, message: 'Column not found in this board' });
    }

    // Get max position in column
    const lastTask = await Task.findOne({ columnId }).sort({ position: -1 });
    const position = lastTask ? lastTask.position + 1 : 0;

    const task = await Task.create({
      title,
      description,
      boardId,
      columnId,
      priority: priority || 'medium',
      labels: labels || [],
      dueDate: dueDate || null,
      assignedTo: assignedTo || [],
      position,
      createdBy: req.user._id,
    });

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'name avatar email')
      .populate('createdBy', 'name avatar');

    // Broadcast via Socket.io to board room
    const io = req.app.get('io');
    if (io) {
      io.to(boardId.toString()).emit('task:created', { task: populatedTask });
    }

    res.status(201).json({ success: true, data: { task: populatedTask } });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/tasks/:id
// @access  Private
const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name avatar email')
      .populate('createdBy', 'name avatar email');

    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const access = await verifyBoardMembership(task.boardId, req.user._id);
    if (access.error) {
      return res.status(access.status).json({ success: false, message: access.error });
    }

    res.status(200).json({ success: true, data: { task } });
  } catch (err) {
    next(err);
  }
};

// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    const existingTask = await Task.findById(req.params.id);
    if (!existingTask) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const access = await verifyBoardMembership(existingTask.boardId, req.user._id);
    if (access.error) {
      return res.status(access.status).json({ success: false, message: access.error });
    }

    const { title, description, priority, labels, dueDate, assignedTo } = req.body;
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (priority !== undefined) updates.priority = priority;
    if (labels !== undefined) updates.labels = labels;
    if (dueDate !== undefined) updates.dueDate = dueDate;
    if (assignedTo !== undefined) updates.assignedTo = assignedTo;

    const task = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    })
      .populate('assignedTo', 'name avatar email')
      .populate('createdBy', 'name avatar');

    const io = req.app.get('io');
    if (io) {
      io.to(task.boardId.toString()).emit('task:updated', { task });
    }

    res.status(200).json({ success: true, data: { task } });
  } catch (err) {
    next(err);
  }
};

// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
  try {
    const existingTask = await Task.findById(req.params.id);
    if (!existingTask) {
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const access = await verifyBoardMembership(existingTask.boardId, req.user._id);
    if (access.error) {
      return res.status(access.status).json({ success: false, message: access.error });
    }

    await existingTask.deleteOne();

    const io = req.app.get('io');
    if (io) {
      io.to(existingTask.boardId.toString()).emit('task:deleted', {
        taskId: existingTask._id,
        columnId: existingTask.columnId,
      });
    }

    res.status(200).json({ success: true, message: 'Task deleted successfully' });
  } catch (err) {
    next(err);
  }
};

// @route   PATCH /api/tasks/:id/move
// @access  Private
const moveTask = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { targetColumnId, newPosition } = req.body;
    const taskId = req.params.id;

    const task = await Task.findById(taskId).session(session);
    if (!task) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Task not found' });
    }

    const access = await verifyBoardMembership(task.boardId, req.user._id);
    if (access.error) {
      await session.abortTransaction();
      return res.status(access.status).json({ success: false, message: access.error });
    }

    const sourceColumnId = task.columnId.toString();
    const oldPosition = task.position;
    const targetColStr = targetColumnId.toString();
    const targetPos = Number(newPosition);

    if (sourceColumnId === targetColStr && oldPosition === targetPos) {
      await session.abortTransaction();
      const populatedTask = await Task.findById(taskId)
        .populate('assignedTo', 'name avatar email')
        .populate('createdBy', 'name avatar');
      return res.status(200).json({ success: true, data: { task: populatedTask } });
    }

    if (sourceColumnId === targetColStr) {
      if (targetPos > oldPosition) {
        await Task.updateMany(
          {
            columnId: sourceColumnId,
            position: { $gt: oldPosition, $lte: targetPos },
            _id: { $ne: taskId },
          },
          { $inc: { position: -1 } },
          { session }
        );
      } else if (targetPos < oldPosition) {
        await Task.updateMany(
          {
            columnId: sourceColumnId,
            position: { $gte: targetPos, $lt: oldPosition },
            _id: { $ne: taskId },
          },
          { $inc: { position: 1 } },
          { session }
        );
      }
    } else {
      await Task.updateMany(
        { columnId: sourceColumnId, position: { $gt: oldPosition } },
        { $inc: { position: -1 } },
        { session }
      );
      await Task.updateMany(
        { columnId: targetColStr, position: { $gte: targetPos } },
        { $inc: { position: 1 } },
        { session }
      );
    }

    task.columnId = targetColumnId;
    task.position = targetPos;
    await task.save({ session });

    await session.commitTransaction();

    const populatedTask = await Task.findById(taskId)
      .populate('assignedTo', 'name avatar email')
      .populate('createdBy', 'name avatar');

    const io = req.app.get('io');
    if (io) {
      io.to(task.boardId.toString()).emit('task:moved', {
        task: populatedTask,
        sourceColumnId,
        targetColumnId: targetColStr,
        newPosition: targetPos,
      });
    }

    res.status(200).json({ success: true, data: { task: populatedTask } });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// @route   GET /api/tasks/my-tasks
// @access  Private
const getMyTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find({ assignedTo: req.user._id })
      .populate('boardId', 'title coverColor')
      .populate('columnId', 'title')
      .populate('assignedTo', 'name avatar')
      .sort({ dueDate: 1, updatedAt: -1 });

    res.status(200).json({ success: true, data: { tasks } });
  } catch (err) {
    next(err);
  }
};

// @route   GET /api/tasks/dashboard
// @access  Private
const getDashboardData = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const boards = await Board.find({
      $or: [{ owner: userId }, { 'members.user': userId }],
    }).select('_id title coverColor');

    const boardIds = boards.map((b) => b._id);

    const [allTasks, completedColumns, myTasks, recentTasks] = await Promise.all([
      Task.find({ boardId: { $in: boardIds } }).select('columnId boardId'),
      Column.find({ boardId: { $in: boardIds }, title: /completed|done/i }).select('_id'),
      Task.find({ boardId: { $in: boardIds }, assignedTo: userId })
        .populate('boardId', 'title coverColor')
        .populate('columnId', 'title')
        .sort({ dueDate: 1, updatedAt: -1 })
        .limit(8),
      Task.find({ boardId: { $in: boardIds } })
        .populate('boardId', 'title coverColor')
        .populate('columnId', 'title')
        .populate('createdBy', 'name avatar')
        .sort({ updatedAt: -1 })
        .limit(8),
    ]);

    const completedColIds = new Set(completedColumns.map((c) => c._id.toString()));
    const completedTasks = allTasks.filter((t) => completedColIds.has(t.columnId.toString())).length;
    const totalTasks = allTasks.length;

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalBoards: boards.length,
          totalTasks,
          completedTasks,
          pendingTasks: totalTasks - completedTasks,
        },
        myTasks,
        recentActivity: recentTasks,
      },
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTask,
  getTask,
  updateTask,
  deleteTask,
  moveTask,
  getMyTasks,
  getDashboardData,
};
