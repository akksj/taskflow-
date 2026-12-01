const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { checkBoardAccess, checkBoardOwner } = require('../middleware/boardAccess');
const {
  getBoards,
  createBoard,
  getBoard,
  updateBoard,
  deleteBoard,
  addMember,
  joinByToken,
  getBoardStats,
} = require('../controllers/boardController');
const { createColumn } = require('../controllers/columnController');

router.get('/', protect, getBoards);

router.post(
  '/',
  protect,
  [body('title').trim().isLength({ min: 2, max: 100 }).withMessage('Title must be 2–100 chars')],
  validate,
  createBoard
);

router.get('/join/:token', protect, joinByToken);
router.post('/join/:token', protect, joinByToken);

router.get('/:id', protect, getBoard);

router.put(
  '/:id',
  protect,
  checkBoardOwner,
  [body('title').optional().trim().isLength({ min: 2, max: 100 })],
  validate,
  updateBoard
);

router.delete('/:id', protect, checkBoardOwner, deleteBoard);

router.post('/:id/members', protect, checkBoardOwner, addMember);

router.get('/:id/stats', protect, checkBoardAccess, getBoardStats);

// Column creation under a board
router.post(
  '/:id/columns',
  protect,
  checkBoardAccess,
  [body('title').trim().isLength({ min: 1, max: 50 }).withMessage('Column title required')],
  validate,
  createColumn
);

module.exports = router;
