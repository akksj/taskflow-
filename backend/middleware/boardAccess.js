const Board = require('../models/Board');

// Helper to verify board membership programmatically
const verifyBoardMembership = async (boardId, userId) => {
  const board = await Board.findById(boardId);
  if (!board) return { error: 'Board not found', status: 404 };

  const uid = userId.toString();
  const isOwner = board.owner.toString() === uid;
  const isMember = board.members.some((m) => m.user.toString() === uid);

  if (!isOwner && !isMember) {
    return { error: 'Access denied: You are not a member of this board', status: 403 };
  }

  return { board, isOwner };
};

// Check if user is a member or owner of the board
const checkBoardAccess = async (req, res, next) => {
  try {
    const boardId = req.params.id || req.params.boardId || req.body.boardId;
    if (!boardId) {
      return res.status(400).json({ success: false, message: 'Board ID required' });
    }

    const result = await verifyBoardMembership(boardId, req.user._id);
    if (result.error) {
      return res.status(result.status).json({ success: false, message: result.error });
    }

    req.board = result.board;
    req.isOwner = result.isOwner;
    next();
  } catch (err) {
    next(err);
  }
};

// Check if user is owner of the board
const checkBoardOwner = async (req, res, next) => {
  try {
    const boardId = req.params.id || req.params.boardId;
    const board = req.board || (await Board.findById(boardId));

    if (!board) {
      return res.status(404).json({ success: false, message: 'Board not found' });
    }

    if (board.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied: Only the board owner can perform this action',
      });
    }

    req.board = board;
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { checkBoardAccess, checkBoardOwner, verifyBoardMembership };
