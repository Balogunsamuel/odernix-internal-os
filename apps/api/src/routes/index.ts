import { Router } from 'express';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import reportRoutes from './report.routes.js';
import siteLogRoutes from './siteLog.routes.js';
import productionRoutes from './production.routes.js';
import resourcePlanRoutes from './resourcePlan.routes.js';
import actionItemRoutes from './actionItem.routes.js';
import dashboardRoutes from './dashboard.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/reports', reportRoutes);
router.use('/logs', siteLogRoutes);
router.use('/production', productionRoutes);
router.use('/plans', resourcePlanRoutes);
router.use('/actions', actionItemRoutes);
router.use('/dashboard', dashboardRoutes);

// Health check
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
