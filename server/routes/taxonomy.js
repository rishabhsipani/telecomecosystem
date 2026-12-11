import { Router } from 'express';

export function createTaxonomyRouter({
  getSupabaseAdmin,
  requireAuth,
  requirePermission,
}) {
  const router = Router();

  // Categories
  router.get(
    '/categories',
    requireAuth,
    requirePermission('view'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        let q = db
          .from('categories')
          .select('*')
          .order('display_order', { ascending: true });
        if (req.query.type) q = q.eq('type', req.query.type);
        const { data, error } = await q;
        if (error) throw error;
        res.json({ categories: data || [] });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/categories',
    requireAuth,
    requirePermission('create'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { type = 'component', name, slug, description = '', icon = 'layers', display_order = 1, status = 'Active' } =
          req.body || {};
        if (!name || !String(name).trim()) {
          return res.status(400).json({ error: 'Category name is required.' });
        }
        const finalSlug =
          slug ||
          String(name)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');

        const { data, error } = await db
          .from('categories')
          .insert({
            type,
            name: String(name).trim(),
            slug: finalSlug,
            description,
            icon,
            display_order,
            status,
          })
          .select()
          .single();

        if (error) throw error;
        res.status(201).json({ category: data });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/categories/:id',
    requireAuth,
    requirePermission('delete'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { data: cat } = await db
          .from('categories')
          .select('*')
          .eq('id', req.params.id)
          .single();
        if (!cat) {
          return res.status(404).json({ error: 'Category not found.' });
        }

        const { count } = await db
          .from('components')
          .select('id', { count: 'exact', head: true })
          .eq('category', cat.name);

        if ((count || 0) > 0) {
          return res.status(409).json({
            error: `Category "${cat.name}" is used by ${count} component(s). Reassign them first.`,
          });
        }

        const { error } = await db
          .from('categories')
          .delete()
          .eq('id', req.params.id);
        if (error) throw error;
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    }
  );

  // Tags
  router.get(
    '/tags',
    requireAuth,
    requirePermission('view'),
    async (_req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { data, error } = await db
          .from('tags')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        res.json({ tags: data || [] });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/tags',
    requireAuth,
    requirePermission('create'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { name, slug, description = '', color = '#2563eb' } = req.body || {};
        if (!name || !String(name).trim()) {
          return res.status(400).json({ error: 'Tag name is required.' });
        }
        const finalSlug =
          slug ||
          String(name)
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-');

        const { data, error } = await db
          .from('tags')
          .insert({
            name: String(name).trim(),
            slug: finalSlug,
            description,
            color,
          })
          .select()
          .single();
        if (error) throw error;
        res.status(201).json({ tag: data });
      } catch (err) {
        next(err);
      }
    }
  );

  router.delete(
    '/tags/:id',
    requireAuth,
    requirePermission('delete'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { error } = await db.from('tags').delete().eq('id', req.params.id);
        if (error) throw error;
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
