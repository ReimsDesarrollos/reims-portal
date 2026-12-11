import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: false, // App privada con sesión: todo se renderiza por request
  partialPrefetching: false,
  experimental: {
    // Al pasar el mouse por un enlace se trae la página completa: el clic se ve instantáneo.
    dynamicOnHover: true,
    // Las páginas ya visitadas se reutilizan unos segundos al volver (los cambios propios refrescan igual).
    staleTimes: { dynamic: 30, static: 180 },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
