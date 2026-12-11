import { Router } from 'express';

export function validateCsvRows(rows) {
  const seenKeys = new Set();
  const validated = rows.map((row, idx) => {
    const errors = [];
    const warnings = [];

    if (!row.ecosystem_id) errors.push('Missing ecosystem_id');

    if (row.hotspot_x !== undefined && row.hotspot_x !== '') {
      const x = Number(row.hotspot_x);
      if (Number.isNaN(x) || x < 0 || x > 100) {
        errors.push('Invalid hotspot_x (must be 0-100)');
      }
    }
    if (row.hotspot_y !== undefined && row.hotspot_y !== '') {
      const y = Number(row.hotspot_y);
      if (Number.isNaN(y) || y < 0 || y > 100) {
        errors.push('Invalid hotspot_y (must be 0-100)');
      }
    }

    if (row.ecosystem_id && row.component_id) {
      const key = `${row.ecosystem_id}::${row.component_id}`;
      if (seenKeys.has(key)) {
        errors.push(`Duplicate (ecosystem_id, component_id) in CSV: ${key}`);
      } else {
        seenKeys.add(key);
      }
    }

    if (row.component_id && !row.component_image_url) {
      warnings.push('No component_image_url supplied');
    }

    return { rowIndex: idx, row, errors, warnings };
  });

  return {
    validated,
    validCount: validated.filter((r) => r.errors.length === 0).length,
    errorCount: validated.filter((r) => r.errors.length > 0).length,
  };
}

export function createCsvRouter({
  getSupabaseAdmin,
  requireAuth,
  requirePermission,
}) {
  const router = Router();

  router.post(
    '/validate',
    requireAuth,
    requirePermission('create'),
    async (req, res) => {
      const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
      const result = validateCsvRows(rows);
      res.json(result);
    }
  );

  router.post(
    '/import',
    requireAuth,
    requirePermission('create'),
    async (req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
        const fileName = req.body?.fileName || 'import.csv';

        const { validated } = validateCsvRows(rows);
        const valid = validated.filter((v) => v.errors.length === 0);
        const failed = validated.filter((v) => v.errors.length > 0);
        const now = new Date().toISOString();

        let ecosystemsUpserted = 0;
        let componentsUpserted = 0;
        let hotspotsUpserted = 0;

        for (const item of valid) {
          const r = item.row;
          await db.from('ecosystems').upsert(
            {
              id: r.ecosystem_id,
              name: r.ecosystem_title || r.ecosystem_id,
              description: r.ecosystem_description || '',
              short_description: r.ecosystem_short_description || '',
              image_url: r.ecosystem_image_url || '',
              thumbnail_url: r.ecosystem_thumbnail_url || r.ecosystem_image_url || '',
              status: r.ecosystem_status === 'published' ? 'published' : 'draft',
              updated_at: now,
            },
            { onConflict: 'id' }
          );
          ecosystemsUpserted += 1;

          if (r.component_id || r.component_title) {
            const compId = r.component_id || `comp_${Date.now().toString(36)}_${item.rowIndex}`;
            await db.from('components').upsert(
              {
                id: compId,
                title: r.component_title || compId,
                category: r.component_category || 'General',
                short_description: r.component_short_description || '',
                detailed_description: r.component_description || '',
                image_url: r.component_image_url || '',
                status: r.component_status === 'draft' ? 'draft' : 'published',
                applications: r.applications
                  ? String(r.applications).split('|').map((s) => s.trim()).filter(Boolean)
                  : [],
                updated_at: now,
              },
              { onConflict: 'id' }
            );
            componentsUpserted += 1;

            const hasCoords = r.hotspot_x !== '' && r.hotspot_y !== '' && r.hotspot_x !== undefined;
            await db.from('hotspots').upsert(
              {
                id: r.hotspot_id || `hs_${r.ecosystem_id}_${compId}`,
                ecosystem_id: r.ecosystem_id,
                component_id: compId,
                x: hasCoords ? Number(r.hotspot_x) : null,
                y: hasCoords ? Number(r.hotspot_y) : null,
                mapped: hasCoords,
                visible: r.hotspot_visible !== 'false',
                display_order: Number(r.hotspot_order) || item.rowIndex + 1,
                updated_at: now,
              },
              { onConflict: 'ecosystem_id,component_id' }
            );
            hotspotsUpserted += 1;
          }
        }

        const errorReport = failed.map((f) => ({
          row: f.rowIndex + 2,
          ecosystem_id: f.row.ecosystem_id || '',
          component_id: f.row.component_id || '',
          errors: f.errors,
        }));

        await db.from('csv_import_history').insert({
          file_name: fileName,
          import_type: 'Bulk CSV',
          total_records: rows.length,
          success_count: valid.length,
          failed_count: failed.length,
          skipped_count: 0,
          status: failed.length === 0 ? 'Completed' : 'Partial',
          error_report: errorReport,
          imported_by: req.user.name || req.user.email,
          imported_at: now,
        });

        res.json({
          ok: true,
          total: rows.length,
          successCount: valid.length,
          failedCount: failed.length,
          ecosystemsUpserted,
          componentsUpserted,
          hotspotsUpserted,
          errorReport,
        });
      } catch (err) {
        next(err);
      }
    }
  );

  router.get(
    '/history',
    requireAuth,
    requirePermission('view'),
    async (_req, res, next) => {
      try {
        const db = getSupabaseAdmin();
        const { data, error } = await db
          .from('csv_import_history')
          .select('*')
          .order('imported_at', { ascending: false })
          .limit(25);
        if (error) throw error;
        res.json({ history: data || [] });
      } catch (err) {
        next(err);
      }
    }
  );

  return router;
}
