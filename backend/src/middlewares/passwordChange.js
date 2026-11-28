export function enforcePasswordChange(req, res, next) {
  if (!req.user) {
    return next();
  }

  if (req.user.must_change_password === 1) {
    // Only allowed endpoints while must_change_password=1:
    // GET /api/auth/me, POST /api/auth/logout, POST /api/auth/change-password
    const path = req.originalUrl.split('?')[0];

    const isAllowedMe = (path === '/api/auth/me' || path === '/auth/me') && req.method === 'GET';
    const isAllowedLogout = (path === '/api/auth/logout' || path === '/auth/logout') && req.method === 'POST';
    const isAllowedChangePass = (path === '/api/auth/change-password' || path === '/auth/change-password') && req.method === 'POST';

    if (!isAllowedMe && !isAllowedLogout && !isAllowedChangePass) {
      return res.status(403).json({
        error: 'É obrigatório redefinir sua senha antes de prosseguir.',
        code: 'PASSWORD_CHANGE_REQUIRED'
      });
    }
  }

  next();
}