/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@sottolink/ui", "@sottolink/domain", "@sottolink/stellar", "@sottolink/db"],
};

export default nextConfig;
