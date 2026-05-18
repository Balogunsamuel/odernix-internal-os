import cron from 'node-cron';
import { markOverdueItems } from '../controllers/actionItem.controller.js';
import { logger } from '../lib/logger.js';

export function initCronJobs(): void {
  // Mark overdue action items - runs daily at 08:00 WAT (07:00 UTC)
  cron.schedule('0 7 * * *', async () => {
    logger.info('Cron job started: overdue items check');
    try {
      const count = await markOverdueItems();
      logger.info('Cron job completed: overdue items', { markedCount: count });
    } catch (error) {
      logger.error('Cron job failed: overdue items', { error });
    }
  }, {
    timezone: 'Africa/Lagos',
  });

  logger.info('Cron jobs initialized');
}
