export function createAuthMiddleware(getSupabaseAdmin) {
  async function requireAuth(req, res, next) {
    try {
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) {
        return res.status(503).json({
          error: 'Supabase is not configured. Check server/.env credentials.',
        });
      }

      const authHeader = req.headers.authorization || '';
      const token = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : '';

      if (!token) {
        return res.status(401).json({ error: 'Missing Bearer access token.' });
      }

      const { data: userData, error: authErr } =
        await supabaseAdmin.auth.getUser(token);

      if (authErr || !userData?.user) {
        return res.status(401).json({ error: 'Invalid or expired token.' });
      }

      const { data: profile, error: profErr } = await supabaseAdmin
        .from('admin_users')
        .select('id, name, email, role_name, status, roles(name, permissions)')
        .eq('id', userData.user.id)
        .single();

      if (profErr || !profile) {
        return res.status(403).json({
          error: 'User does not have an admin profile.',
        });
      }

      if (profile.status !== 'Active') {
        return res.status(403).json({ error: 'Account is deactivated.' });
      }

      req.user = {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        role: profile.role_name,
        permissions: profile.roles?.permissions || {},
      };
      next();
    } catch (err) {
      next(err);
    }
  }

  function requirePermission(permissionKey) {
    return (req, res, next) => {
      if (!req.user) {
        return res.status(401).json({ error: 'Authentication required.' });
      }
      if (req.user.role === 'Super Admin') {
        return next();
      }
      if (!req.user.permissions?.[permissionKey]) {
        return res.status(403).json({
          error: `Permission denied: requires "${permissionKey}".`,
        });
      }
      return next();
    };
  }

  return { requireAuth, requirePermission };
}
