/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@sottolink/domain", "@sottolink/stellar", "@sottolink/db", "@sottolink/ui"],
  serverExternalPackages: ["@electric-sql/pglite", "pg"],
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
      ".mjs": [".mts", ".mjs"],
      ".cjs": [".cts", ".cjs"],
    };
    return config;
  },
};

export default nextConfig;
