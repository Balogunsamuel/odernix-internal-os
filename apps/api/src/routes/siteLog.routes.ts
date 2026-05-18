import { Router } from 'express';
import {
  getSiteLogs,
  getSiteLogById,
  createSiteLog,
  updateSiteLog,
  deleteSiteLog,
} from '../controllers/siteLog.controller.js';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../lib/upload.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getSiteLogs);
router.get('/:id', getSiteLogById);
router.post('/', upload.array('photos', 5), createSiteLog);
router.patch('/:id', upload.array('photos', 5), updateSiteLog);
router.delete('/:id', deleteSiteLog);

export default router;
