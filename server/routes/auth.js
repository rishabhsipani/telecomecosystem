import { Router } from 'express';

export function createAuthRouter({
  getSupabasePublic,
  getSupabaseAdmin,
  requireAuth,
}) {
  const router = Router();

  router.post('/login', async (req, res, next) => {
    try {
      const supabasePublic = getSupabasePublic();
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabasePublic || !supabaseAdmin) {
        return res.status(503).json({
          error: 'Supabase is not configured on the server.',
        });
      }

      const { email, password } = req.body || {};
      if (!email || !password) {
        return res
          .status(400)
          .json({ error: 'Email and password are required.' });
      }

      const { data, error } = await supabasePublic.auth.signInWithPassword({
        email,
        password,
      });

      if (error || !data?.session) {
        return res
          .status(401)
          .json({ error: error?.message || 'Invalid credentials.' });
      }

      const { data: profile } = await supabaseAdmin
        .from('admin_users')
        .select('id, name, email, role_name, status, roles(permissions)')
        .eq('id', data.user.id)
        .single();

      if (profile && profile.status !== 'Active') {
        return res.status(403).json({ error: 'Account is deactivated.' });
      }

      await supabaseAdmin
        .from('admin_users')
        .update({ last_active: new Date().toISOString() })
        .eq('id', data.user.id);

      return res.json({
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: data.session.expires_at,
        user: {
          id: data.user.id,
          name: profile?.name || data.user.email,
          email: data.user.email,
          role: profile?.role_name || 'Viewer',
          permissions: profile?.roles?.permissions || {},
        },
      });
    } catch (err) {
      next(err);
    }
  });

  router.post('/logout', requireAuth, async (_req, res) => {
    res.json({ ok: true });
  });

  router.get('/me', requireAuth, async (req, res) => {
    res.json({ user: req.user });
  });

  return router;
}
