import { Router } from 'express';
import videoRoutes from './video/admin.video.routes.js';
import dashboardRoutes from './dashboard/dashboard.routes.js';
import analyticsRoutes from './analytics/admin.analytics.routes.js';
import filesRoutes from './files/admin.files.routes.js';

const router = Router();

router.use('/', videoRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/files', filesRoutes);

export default router;
