// Simple in-memory rate limiter per IP
let attempts = new Map();

export function resetRateLimits() {
  attempts.clear();
}

export function loginRateLimiter(maxAttempts = 5, windowMs = 60 * 1000) {
  return (req, res, next) => {
    // In test environment, skip unless header x-test-rate-limit is explicitly present
    if (process.env.NODE_ENV === 'test' && !req.headers['x-test-rate-limit']) {
      return next();
    }

    const ip = req.ip || req.connection.remoteAddress || 'unknown-ip';
    const now = Date.now();

    const record = attempts.get(ip) || { count: 0, firstAttempt: now };

    if (now - record.firstAttempt > windowMs) {
      // Window expired, reset
      attempts.set(ip, { count: 1, firstAttempt: now });
      return next();
    }

    if (record.count >= maxAttempts) {
      const waitSeconds = Math.ceil((record.firstAttempt + windowMs - now) / 1000);
      return res.status(429).json({
        error: `Muitas tentativas de login. Tente novamente em ${waitSeconds} segundos.`
      });
    }

    record.count += 1;
    attempts.set(ip, record);
    next();
  };
}