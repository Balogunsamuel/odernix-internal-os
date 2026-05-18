import { Router } from 'express';
import {
  getResourcePlans,
  getResourcePlanById,
  createResourcePlan,
  updateResourcePlan,
  approveResourcePlan,
  rejectResourcePlan,
} from '../controllers/resourcePlan.controller.js';
import { authenticate, adminOnly } from '../middleware/auth.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

router.get('/', getResourcePlans);
router.get('/:id', getResourcePlanById);
router.post('/', createResourcePlan);
router.patch('/:id', updateResourcePlan);
router.patch('/:id/approve', adminOnly, approveResourcePlan);
router.patch('/:id/reject', adminOnly, rejectResourcePlan);

export default router;
