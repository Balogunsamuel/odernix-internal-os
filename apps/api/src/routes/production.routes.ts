import { Router } from 'express';
import {
  getProductionLogs,
  getProductionStats,
  getProductionAnalysis,
  createProductionLog,
  updateProductionLog,
  deleteProductionLog,
} from '../controllers/production.controller.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getProductionLogs);
router.get('/stats', getProductionStats);
router.get('/analysis', getProductionAnalysis);
router.post('/', createProductionLog);
router.patch('/:id', updateProductionLog);
router.delete('/:id', deleteProductionLog);

export default router;
