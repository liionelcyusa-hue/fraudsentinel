const DEV_JWT_SECRET = 'fraudsentinel_local_development_jwt_secret_change_me';

function getJwtSecret() {
  const secret = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? '' : DEV_JWT_SECRET);

  if (!secret) {
    throw new Error('JWT_SECRET must be set in production');
  }

  return secret;
}

module.exports = { getJwtSecret };
