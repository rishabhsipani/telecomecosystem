import { Router } from 'express';

export function createEcosystemsRouter({
  getSupabaseAdmin,
  requireAuth,
  requirePermission,
}) {
  const router = Router();

  // Public read-only endpoint: only returns published ecosystems + visible mapped hotspots
  router.get('/public/:id', async (req, res, next) => {
    try {
      const db = getSupabaseAdmin();
      if (!db) return res.status(503).json({ error: 'Database not configured.' });

      const { data: eco, error: ecoErr } = await db
        .from('ecosystems')
        .select('*')
        .eq('id', req.params.id)
        .eq('status', 'published')
        .single();

      if (ecoErr || !eco) {
        return res.status(404).json({ error: 'Published ecosystem not found.' });
      }

      const { data: hotspots, error: hsErr } = await db
        .from('hotspots')
        .select(
          '*, components(*, component_features(*), component_specifications(*))'
        )
        .eq('ecosystem_id', eco.id)
        .eq('visible', true)
        .eq('mapped', true)
        .order('display_order', { ascending: true });

      if (hsErr) throw hsErr;

      const viewerHotspots = (hotspots || [])
        .filter((h) => h.components && h.components.status === 'published')
        .map((h) => {
          const c = h.components;
          const features = (c.component_features || [])
            .sort((a, b) => a.display_order - b.display_order)
            .map((f) => f.title)
            .filter(Boolean);
          const specs = (c.component_specifications || [])
            .sort((a, b) => a.display_order - b.display_order)
            .map((s) => ({ label: s.spec_key, value: s.spec_value }));

          return {
            id: c.id,
            name: c.title,
            category: c.category || 'GENERAL',
            x: Number(h.x),
            y: Number(h.y),
            icon: c.image_url || eco.image_url,
            description: c.short_description || '',
            connections: c.connected_systems || [],
            details: {
              purpose: c.detailed_description || c.short_description || '',
              functionality: '',
              applications: features.length ? features : c.applications || [],
              specs,
              externalLinks: c.external_links || [],
            },
          };
        });

      return res.json({
        ecosystem: eco,
        viewerData: {
          image: eco.image_url,
          imageWidth: eco.image_width || 1672,
          imageHeight: eco.image_height || 941,
          hotspots: viewerHotspots,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  // Admin: List all ecosystems
  router.get(
    '/',
    requireAuth,
    requirePermission('view'),
    async (_req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { data, error } = await db
          .from('ecosystems')
          .select('*')
          .order('updated_at', { ascending: false });
        if (error) throw error;
        res.json({ ecosystems: data || [] });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin: Get single ecosystem with hotspots & components
  router.get(
    '/:id',
    requireAuth,
    requirePermission('view'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { data: eco, error } = await db
          .from('ecosystems')
          .select('*')
          .eq('id', req.params.id)
          .single();
        if (error || !eco) {
          return res.status(404).json({ error: 'Ecosystem not found.' });
        }

        const { data: hotspots, error: hsErr } = await db
          .from('hotspots')
          .select(
            '*, components(*, component_features(*), component_specifications(*))'
          )
          .eq('ecosystem_id', eco.id)
          .order('display_order', { ascending: true });
        if (hsErr) throw hsErr;

        res.json({ ecosystem: eco, hotspots: hotspots || [] });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin: Create ecosystem
  router.post(
    '/',
    requireAuth,
    requirePermission('create'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const {
          id,
          name,
          description = '',
          short_description = '',
          image_url = '',
          thumbnail_url = '',
          image_width = 1672,
          image_height = 941,
          status = 'draft',
        } = req.body || {};

        if (!name || !String(name).trim()) {
          return res.status(400).json({ error: 'Ecosystem name is required.' });
        }

        const ecoId = id || `eco_${Date.now().toString(36)}`;
        const now = new Date().toISOString();

        const { data, error } = await db
          .from('ecosystems')
          .insert({
            id: ecoId,
            name: String(name).trim(),
            description,
            short_description,
            image_url,
            thumbnail_url: thumbnail_url || image_url,
            image_width,
            image_height,
            status: status === 'published' ? 'published' : 'draft',
            created_by: req.user.id,
            created_at: now,
            updated_at: now,
          })
          .select()
          .single();

        if (error) throw error;
        res.status(201).json({ ecosystem: data });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin: Update ecosystem
  router.put(
    '/:id',
    requireAuth,
    requirePermission('edit'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const allowed = [
          'name',
          'description',
          'short_description',
          'image_url',
          'thumbnail_url',
          'image_width',
          'image_height',
          'category_id',
          'seo_title',
          'seo_description',
        ];
        const patch = { updated_at: new Date().toISOString() };
        allowed.forEach((k) => {
          if (req.body?.[k] !== undefined) patch[k] = req.body[k];
        });

        const { data, error } = await db
          .from('ecosystems')
          .update(patch)
          .eq('id', req.params.id)
          .select()
          .single();

        if (error || !data) {
          return res.status(404).json({ error: 'Ecosystem not found.' });
        }
        res.json({ ecosystem: data });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin: Publish / Save Draft workflow
  router.post(
    '/:id/publish',
    requireAuth,
    requirePermission('publish'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { data, error } = await db
          .from('ecosystems')
          .update({
            status: 'published',
            updated_at: new Date().toISOString(),
          })
          .eq('id', req.params.id)
          .select()
          .single();
        if (error || !data) {
          return res.status(404).json({ error: 'Ecosystem not found.' });
        }
        res.json({ ecosystem: data });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/:id/draft',
    requireAuth,
    requirePermission('edit'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { data, error } = await db
          .from('ecosystems')
          .update({
            status: 'draft',
            updated_at: new Date().toISOString(),
          })
          .eq('id', req.params.id)
          .select()
          .single();
        if (error || !data) {
          return res.status(404).json({ error: 'Ecosystem not found.' });
        }
        res.json({ ecosystem: data });
      } catch (err) {
        next(err);
      }
    }
  );

  // Admin: Delete ecosystem
  router.delete(
    '/:id',
    requireAuth,
    requirePermission('delete'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { error } = await db
          .from('ecosystems')
          .delete()
          .eq('id', req.params.id);
        if (error) throw error;
        res.json({ ok: true, id: req.params.id });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
