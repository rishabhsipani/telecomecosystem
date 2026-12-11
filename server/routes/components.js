import { Router } from 'express';

export function createComponentsRouter({
  getSupabaseAdmin,
  requireAuth,
  requirePermission,
}) {
  const router = Router();

  router.get(
    '/',
    requireAuth,
    requirePermission('view'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { status, category, search } = req.query;
        let query = db
          .from('components')
          .select(
            '*, component_features(*), component_specifications(*), hotspots(id, ecosystem_id, x, y, mapped, visible, display_order)'
          )
          .order('updated_at', { ascending: false });

        if (status && status !== 'all') query = query.eq('status', status);
        if (category && category !== 'ALL') {
          query = query.eq('category', category);
        }

        const { data, error } = await query;
        if (error) throw error;

        let list = data || [];
        if (search) {
          const q = String(search).toLowerCase();
          list = list.filter(
            (c) =>
              c.title.toLowerCase().includes(q) ||
              (c.category || '').toLowerCase().includes(q)
          );
        }
        res.json({ components: list });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/',
    requireAuth,
    requirePermission('create'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const {
          id,
          title,
          category = 'General',
          short_description = '',
          detailed_description = '',
          image_url = '',
          status = 'draft',
          applications = [],
          connected_systems = [],
          external_links = [],
          features = [],
          specifications = [],
          ecosystem_id,
          x = null,
          y = null,
        } = req.body || {};

        if (!title || !String(title).trim()) {
          return res.status(400).json({ error: 'Component title is required.' });
        }

        const compId = id || `comp_${Date.now().toString(36)}`;
        const now = new Date().toISOString();

        const { data: comp, error } = await db
          .from('components')
          .insert({
            id: compId,
            title: String(title).trim(),
            category,
            short_description,
            detailed_description,
            image_url,
            status: status === 'published' ? 'published' : 'draft',
            applications,
            connected_systems,
            external_links,
            created_at: now,
            updated_at: now,
          })
          .select()
          .single();

        if (error) throw error;

        if (Array.isArray(features) && features.length > 0) {
          await db.from('component_features').insert(
            features.map((f, idx) => ({
              component_id: compId,
              title: typeof f === 'string' ? f : f.text || f.title || '',
              description: typeof f === 'string' ? '' : f.description || '',
              display_order: idx + 1,
            }))
          );
        }

        if (Array.isArray(specifications) && specifications.length > 0) {
          await db.from('component_specifications').insert(
            specifications.map((s, idx) => ({
              component_id: compId,
              spec_key: s.key || s.label || '',
              spec_value: s.value || '',
              display_order: idx + 1,
            }))
          );
        }

        if (ecosystem_id) {
          const hasCoords = x !== null && y !== null;
          await db.from('hotspots').upsert(
            {
              id: `hs_${ecosystem_id}_${compId}`,
              ecosystem_id,
              component_id: compId,
              x: hasCoords ? Number(x) : null,
              y: hasCoords ? Number(y) : null,
              mapped: hasCoords,
              visible: status !== 'draft',
              display_order: 1,
              updated_at: now,
            },
            { onConflict: 'ecosystem_id,component_id' }
          );
        }

        res.status(201).json({ component: comp });
      } catch (err) {
        next(err);
      }
    }
  );

  router.put(
    '/:id',
    requireAuth,
    requirePermission('edit'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const allowed = [
          'title',
          'category',
          'short_description',
          'detailed_description',
          'image_url',
          'gallery',
          'icon',
          'status',
          'applications',
          'connected_systems',
          'external_links',
          'seo_title',
          'seo_description',
        ];
        const patch = { updated_at: new Date().toISOString() };
        allowed.forEach((k) => {
          if (req.body?.[k] !== undefined) patch[k] = req.body[k];
        });

        const { data: comp, error } = await db
          .from('components')
          .update(patch)
          .eq('id', req.params.id)
          .select()
          .single();

        if (error || !comp) {
          return res.status(404).json({ error: 'Component not found.' });
        }

        if (Array.isArray(req.body?.features)) {
          await db
            .from('component_features')
            .delete()
            .eq('component_id', comp.id);
          if (req.body.features.length > 0) {
            await db.from('component_features').insert(
              req.body.features.map((f, idx) => ({
                component_id: comp.id,
                title: typeof f === 'string' ? f : f.text || f.title || '',
                description: typeof f === 'string' ? '' : f.description || '',
                display_order: idx + 1,
              }))
            );
          }
        }

        if (Array.isArray(req.body?.specifications)) {
          await db
            .from('component_specifications')
            .delete()
            .eq('component_id', comp.id);
          if (req.body.specifications.length > 0) {
            await db.from('component_specifications').insert(
              req.body.specifications.map((s, idx) => ({
                component_id: comp.id,
                spec_key: s.key || s.label || '',
                spec_value: s.value || '',
                display_order: idx + 1,
              }))
            );
          }
        }

        res.json({ component: comp });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/bulk',
    requireAuth,
    requirePermission('edit'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { ids, action, status } = req.body || {};
        if (!Array.isArray(ids) || ids.length === 0) {
          return res.status(400).json({ error: 'ids array is required.' });
        }

        if (action === 'delete') {
          if (
            req.user.role !== 'Super Admin' &&
            !req.user.permissions?.delete
          ) {
            return res.status(403).json({ error: 'Delete permission denied.' });
          }
          const { error } = await db.from('components').delete().in('id', ids);
          if (error) throw error;
          return res.json({ ok: true, deleted: ids.length });
        }

        const nextStatus = status === 'draft' ? 'draft' : 'published';
        const { error } = await db
          .from('components')
          .update({ status: nextStatus, updated_at: new Date().toISOString() })
          .in('id', ids);
        if (error) throw error;
        return res.json({ ok: true, updated: ids.length, status: nextStatus });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/:id',
    requireAuth,
    requirePermission('delete'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { error } = await db
          .from('components')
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
