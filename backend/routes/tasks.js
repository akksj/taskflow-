const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createTask,
  getTask,
  updateTask,
  deleteTask,
  moveTask,
  getMyTasks,
  getDashboardData,
} = require('../controllers/taskController');

router.get('/dashboard', protect, getDashboardData);
router.get('/my-tasks', protect, getMyTasks);

router.post(
  '/',
  protect,
  [
    body('title').trim().isLength({ min: 1, max: 200 }).withMessage('Task title required'),
    body('boardId').notEmpty().withMessage('Board ID required'),
    body('columnId').notEmpty().withMessage('Column ID required'),
  ],
  validate,
  createTask
);

router.get('/:id', protect, getTask);

router.put(
  '/:id',
  protect,
  [body('title').optional().trim().isLength({ min: 1, max: 200 })],
  validate,
  updateTask
);

router.delete('/:id', protect, deleteTask);

router.patch(
  '/:id/move',
  protect,
  [
    body('targetColumnId').notEmpty().withMessage('Target column ID required'),
    body('newPosition').isNumeric().withMessage('New position required'),
  ],
  validate,
  moveTask
);

module.exports = router;
