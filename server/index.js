import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createSupabaseClients } from './config/supabase.js';
import { createAuthMiddleware } from './middleware/auth.js';
import { createAuthRouter } from './routes/auth.js';
import { createEcosystemsRouter } from './routes/ecosystems.js';
import { createComponentsRouter } from './routes/components.js';
import { createHotspotsRouter } from './routes/hotspots.js';
import { createTaxonomyRouter } from './routes/taxonomy.js';
import { createMediaRouter } from './routes/media.js';
import { createCsvRouter } from './routes/csv.js';
import { createSettingsRouter } from './routes/settings.js';

export function createApp(overrides = {}) {
  const app = express();
  const clients = overrides.clients || createSupabaseClients(process.env);

  const getSupabaseAdmin = () => clients.supabaseAdmin;
  const getSupabasePublic = () => clients.supabasePublic;
  const getBucket = () => clients.bucket || 'ecosystem-media';

  const { requireAuth, requirePermission } =
    createAuthMiddleware(getSupabaseAdmin);

  const configuredOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (
          configuredOrigins.includes(origin) ||
          origin === 'https://rishabhsipani.github.io' ||
          /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'ecosystem-studio-server',
      supabaseConfigured: Boolean(clients.configured),
    });
  });

  app.use(
    '/api/auth',
    createAuthRouter({ getSupabasePublic, getSupabaseAdmin, requireAuth })
  );
  app.use(
    '/api/ecosystems',
    createEcosystemsRouter({ getSupabaseAdmin, requireAuth, requirePermission })
  );
  app.use(
    '/api/components',
    createComponentsRouter({ getSupabaseAdmin, requireAuth, requirePermission })
  );
  app.use(
    '/api/hotspots',
    createHotspotsRouter({ getSupabaseAdmin, requireAuth, requirePermission })
  );
  app.use(
    '/api/taxonomy',
    createTaxonomyRouter({ getSupabaseAdmin, requireAuth, requirePermission })
  );
  app.use(
    '/api/media',
    createMediaRouter({
      getSupabaseAdmin,
      getBucket,
      requireAuth,
      requirePermission,
    })
  );
  app.use(
    '/api/csv',
    createCsvRouter({ getSupabaseAdmin, requireAuth, requirePermission })
  );
  app.use(
    '/api/settings',
    createSettingsRouter({ getSupabaseAdmin, requireAuth, requirePermission })
  );

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err);
    res.status(err.status || 500).json({
      error: err.message || 'Internal server error',
    });
  });

  return app;
}

const isMain = process.argv[1]?.endsWith('index.js');
if (isMain) {
  const port = Number(process.env.PORT) || 4000;
  const app = createApp();
  app.listen(port, () => {
    console.log(`Ecosystem Studio API listening on http://localhost:${port}`);
  });
}
