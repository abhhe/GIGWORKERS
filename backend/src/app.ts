import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env';
import { checkDatabaseConnection } from './utils/db';
import { requestLogger } from './utils/logger';
import { UPLOADS_DIR } from './utils/uploadSecurity';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import workerRoutes from './routes/worker.routes';
import workerDiscoveryRoutes from './routes/workerDiscovery.routes';
import portfolioRoutes from './routes/portfolio.routes';
import skillRoutes from './routes/skill.routes';
import matchingRoutes from './routes/matching.routes';
import enquiryRoutes from './routes/enquiry.routes';
import jobRoutes from './routes/job.routes';
import applicationRoutes from './routes/application.routes';
import notificationRoutes from './routes/notification.routes';
import aiRoutes from './routes/ai.routes';
import complaintRoutes from './routes/complaint.routes';
import customerRoutes from './routes/customer.routes';
import adminRoutes from './routes/admin.routes';
import docsRoutes from './routes/docs.routes';
import locationRoutes from './routes/location.routes';

export const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
function isAllowedOrigin(origin: string): boolean {
  if (env.CORS_ORIGINS.includes(origin)) return true;
  try {
    const u = new URL(origin);
    if (
      u.protocol === 'https:' &&
      (u.hostname.endsWith('.onrender.com') || u.hostname.endsWith('.vercel.app'))
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || isAllowedOrigin(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(requestLogger);

async function healthHandler(_req: express.Request, res: express.Response) {
  const dbConnected = await checkDatabaseConnection();
  const statusCode = dbConnected ? 200 : 503;
  return res.status(statusCode).json({
    status: dbConnected ? 'ok' : 'degraded',
    database: dbConnected ? 'connected' : 'disconnected',
    persistence: env.IS_PERSISTENT_DISK ? 'persistent-disk' : 'ephemeral-local',
    timestamp: new Date().toISOString(),
  });
}

app.get('/', (_req: express.Request, res: express.Response) => {
  return res.status(200).json({
    service: 'KAAM-SETU Backend API',
    status: 'ok',
    docsUrl: '/api/v1/docs',
    healthUrl: '/api/v1/health',
  });
});

app.get('/health', healthHandler);
app.get('/api/v1/health', healthHandler);

app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/skills', skillRoutes);
app.use('/api/v1/matching', matchingRoutes);
app.use('/api/v1/enquiries', enquiryRoutes);
app.use('/api/v1/jobs', jobRoutes);
app.use('/api/v1', applicationRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/ai', aiRoutes);
app.use('/api/v1', complaintRoutes);
app.use('/api/v1/workers/me/projects', portfolioRoutes);
app.use('/api/v1/workers', workerRoutes);
app.use('/api/v1/workers', workerDiscoveryRoutes);
app.use('/api/v1/customers', customerRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/location', locationRoutes);
app.use('/api/v1', docsRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
