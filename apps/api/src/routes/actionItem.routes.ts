import { Router } from 'express';
import {
  getActionItems,
  getActionItemById,
  createActionItem,
  updateActionItem,
  deleteActionItem,
} from '../controllers/actionItem.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getActionItems);
router.get('/:id', getActionItemById);
router.post('/', createActionItem);
router.patch('/:id', updateActionItem);
router.delete('/:id', deleteActionItem);

export default router;
