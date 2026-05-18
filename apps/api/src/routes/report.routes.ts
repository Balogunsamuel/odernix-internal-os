import { Router } from 'express';
import {
  getReports,
  getMissingReports,
  getReportById,
  createReport,
  updateReportStatus,
} from '../controllers/report.controller.js';
import { authenticate, adminOnly } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getReports);
router.get('/missing', getMissingReports);
router.get('/:id', getReportById);
router.post('/', createReport);
router.patch('/:id/status', adminOnly, updateReportStatus);

export default router;
