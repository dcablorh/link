/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  webpack(config) {
    config.resolve.extensionAlias = {
      ...config.resolve.extensionAlias,
      '.js': ['.js', '.ts', '.tsx'],
    };
    return config;
  },
  transpilePackages: ["@sottolink/ui", "@sottolink/domain", "@sottolink/stellar", "@sottolink/db"],
};

export default nextConfig;
