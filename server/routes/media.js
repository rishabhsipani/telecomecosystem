import { Router } from 'express';
import multer from 'multer';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
});

function detectMediaType(mime = '', name = '') {
  const lower = `${mime} ${name}`.toLowerCase();
  if (lower.includes('video') || /\.(mp4|webm|mov)$/.test(lower)) return 'video';
  if (
    lower.includes('pdf') ||
    lower.includes('document') ||
    /\.(pdf|doc|docx|txt|csv)$/.test(lower)
  ) {
    return 'document';
  }
  return 'image';
}

export function createMediaRouter({
  getSupabaseAdmin,
  getBucket,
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
        const { data, error } = await db
          .from('media_assets')
          .select('*')
          .order('created_at', { ascending: false });
        if (error) throw error;
        res.json({ media: data || [] });
      } catch (err) {
        next(err);
      }
    }
  );

  router.post(
    '/upload',
    requireAuth,
    requirePermission('create'),
    upload.single('file'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const bucket = getBucket();
        if (!req.file) {
          return res.status(400).json({ error: 'No file uploaded.' });
        }

        const safeName = req.file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
        const storagePath = `${Date.now()}_${safeName}`;

        const { error: uploadErr } = await db.storage
          .from(bucket)
          .upload(storagePath, req.file.buffer, {
            contentType: req.file.mimetype,
            upsert: false,
          });
        if (uploadErr) throw uploadErr;

        const { data: pub } = db.storage.from(bucket).getPublicUrl(storagePath);
        const mediaType = detectMediaType(
          req.file.mimetype,
          req.file.originalname
        );
        const ext =
          req.file.originalname.split('.').pop()?.toUpperCase() || 'FILE';

        const { data: asset, error: dbErr } = await db
          .from('media_assets')
          .insert({
            name: req.file.originalname,
            storage_path: storagePath,
            url: pub.publicUrl,
            media_type: mediaType,
            format: ext,
            size_bytes: req.file.size,
            ecosystem_id: req.body?.ecosystem_id || null,
            component_id: req.body?.component_id || null,
            uploaded_by: req.user.id,
          })
          .select()
          .single();

        if (dbErr) throw dbErr;
        res.status(201).json({ media: asset });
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
        const { name, ecosystem_id, component_id } = req.body || {};
        const patch = {};
        if (name !== undefined) patch.name = name;
        if (ecosystem_id !== undefined) patch.ecosystem_id = ecosystem_id;
        if (component_id !== undefined) patch.component_id = component_id;

        const { data, error } = await db
          .from('media_assets')
          .update(patch)
          .eq('id', req.params.id)
          .select()
          .single();

        if (error || !data) {
          return res.status(404).json({ error: 'Media asset not found.' });
        }
        res.json({ media: data });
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
        const bucket = getBucket();
        const { data: asset } = await db
          .from('media_assets')
          .select('*')
          .eq('id', req.params.id)
          .single();

        if (!asset) {
          return res.status(404).json({ error: 'Media asset not found.' });
        }

        if (asset.storage_path) {
          await db.storage.from(bucket).remove([asset.storage_path]);
        }

        const { error } = await db
          .from('media_assets')
          .delete()
          .eq('id', req.params.id);
        if (error) throw error;
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
