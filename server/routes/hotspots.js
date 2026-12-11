import { Router } from 'express';

export function createHotspotsRouter({
  getSupabaseAdmin,
  requireAuth,
  requirePermission,
}) {
  const router = Router();

  function validateCoords(x, y) {
    if (x === null || y === null || x === undefined || y === undefined) {
      return { valid: true, mapped: false, x: null, y: null };
    }
    const nx = Number(x);
    const ny = Number(y);
    if (
      Number.isNaN(nx) ||
      Number.isNaN(ny) ||
      nx < 0 ||
      nx > 100 ||
      ny < 0 ||
      ny > 100
    ) {
      return { valid: false };
    }
    return { valid: true, mapped: true, x: nx, y: ny };
  }

  router.post(
    '/',
    requireAuth,
    requirePermission('create'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const {
          ecosystem_id,
          component_id,
          x = null,
          y = null,
          hotspot_type = 'point',
          label = '',
          description = '',
          visible = true,
          display_order = 1,
        } = req.body || {};

        if (!ecosystem_id || !component_id) {
          return res.status(400).json({
            error: 'ecosystem_id and component_id are required.',
          });
        }

        const coords = validateCoords(x, y);
        if (!coords.valid) {
          return res
            .status(400)
            .json({ error: 'Coordinates x and y must be between 0 and 100.' });
        }

        const now = new Date().toISOString();
        const { data, error } = await db
          .from('hotspots')
          .upsert(
            {
              id: `hs_${ecosystem_id}_${component_id}`,
              ecosystem_id,
              component_id,
              x: coords.x,
              y: coords.y,
              mapped: coords.mapped,
              hotspot_type,
              label,
              description,
              visible: Boolean(visible),
              display_order: Number(display_order) || 1,
              updated_at: now,
            },
            { onConflict: 'ecosystem_id,component_id' }
          )
          .select()
          .single();

        if (error) throw error;
        res.status(201).json({ hotspot: data });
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
        const patch = { updated_at: new Date().toISOString() };

        if (req.body?.x !== undefined || req.body?.y !== undefined) {
          const coords = validateCoords(req.body.x, req.body.y);
          if (!coords.valid) {
            return res.status(400).json({
              error: 'Coordinates x and y must be between 0 and 100.',
            });
          }
          patch.x = coords.x;
          patch.y = coords.y;
          patch.mapped = coords.mapped;
        }

        ['hotspot_type', 'label', 'description', 'visible', 'display_order'].forEach(
          (k) => {
            if (req.body?.[k] !== undefined) patch[k] = req.body[k];
          }
        );

        const { data, error } = await db
          .from('hotspots')
          .update(patch)
          .eq('id', req.params.id)
          .select()
          .single();

        if (error || !data) {
          return res.status(404).json({ error: 'Hotspot not found.' });
        }
        res.json({ hotspot: data });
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
          .from('hotspots')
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
