/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      // Strona rezerwacji ma się dać osadzić w iframe na KAŻDEJ stronie klienta.
      { source: "/r/:path*", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors *" }] },
      { source: "/widget.js", headers: [{ key: "Cache-Control", value: "public, max-age=300" }, { key: "Access-Control-Allow-Origin", value: "*" }] },
      { source: "/:path((?!r/).*)", headers: [{ key: "X-Frame-Options", value: "DENY" }] },
    ];
  },
};
export default nextConfig;
