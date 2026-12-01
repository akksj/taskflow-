const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const { updateColumn, deleteColumn, reorderColumns } = require('../controllers/columnController');

router.put(
  '/:id',
  protect,
  [body('title').optional().trim().isLength({ min: 1, max: 50 })],
  validate,
  updateColumn
);

router.delete('/:id', protect, deleteColumn);

router.patch('/reorder', protect, reorderColumns);

module.exports = router;
