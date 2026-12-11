import { Router } from 'express';

export function createSettingsRouter({
  getSupabaseAdmin,
  requireAuth,
  requirePermission,
}) {
  const router = Router();

  router.get(
    '/',
    requireAuth,
    requirePermission('view'),
    async (_req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const [{ data: cfg }, { data: roles }, { data: users }] =
          await Promise.all([
            db.from('platform_settings').select('*').eq('id', 'default').single(),
            db.from('roles').select('*'),
            db.from('admin_users').select('*').order('created_at', { ascending: true }),
          ]);
        res.json({
          settings: cfg || null,
          roles: roles || [],
          users: users || [],
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.put(
    '/',
    requireAuth,
    requirePermission('manageSettings'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { general, appearance, advanced } = req.body || {};
        const { data, error } = await db
          .from('platform_settings')
          .upsert({
            id: 'default',
            general: general || {},
            appearance: appearance || {},
            advanced: advanced || {},
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();
        if (error) throw error;
        res.json({ settings: data });
      } catch (err) {
        next(err);
      }
    }
  );

  router.put(
    '/roles/:name',
    requireAuth,
    requirePermission('manageUsers'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { data, error } = await db
          .from('roles')
          .update({ permissions: req.body?.permissions || {} })
          .eq('name', req.params.name)
          .select()
          .single();
        if (error || !data) {
          return res.status(404).json({ error: 'Role not found.' });
        }
        res.json({ role: data });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    '/backup',
    requireAuth,
    requirePermission('manageSettings'),
    async (_req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const [eco, comp, hs, cat, tag, media, cfg] = await Promise.all([
          db.from('ecosystems').select('*'),
          db.from('components').select('*'),
          db.from('hotspots').select('*'),
          db.from('categories').select('*'),
          db.from('tags').select('*'),
          db.from('media_assets').select('*'),
          db.from('platform_settings').select('*').eq('id', 'default').single(),
        ]);
        res.json({
          exportedAt: new Date().toISOString(),
          ecosystems: eco.data || [],
          components: comp.data || [],
          hotspots: hs.data || [],
          categories: cat.data || [],
          tags: tag.data || [],
          media: media.data || [],
          settings: cfg.data || null,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
