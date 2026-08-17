/** @type {import('next').NextConfig} */
const nextConfig = {
  // better-sqlite3 ships a native binary; keep it external to the
  // server bundle instead of letting webpack try to bundle it.
  serverExternalPackages: ['better-sqlite3'],
};

module.exports = nextConfig;
