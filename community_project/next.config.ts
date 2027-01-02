import type {NextConfig} from "next";
const config:NextConfig={
 outputFileTracingRoot:process.cwd(),
 distDir:process.env.NEXT_BUILD_DIR||".next",
 async headers(){return [{source:"/:path*",headers:[{key:"X-Content-Type-Options",value:"nosniff"},{key:"X-Frame-Options",value:"DENY"},{key:"Referrer-Policy",value:"strict-origin-when-cross-origin"}]},{source:"/admin/:path*",headers:[{key:"Cache-Control",value:"private, no-store"},{key:"X-Robots-Tag",value:"noindex, nofollow"},{key:"Content-Security-Policy",value:"frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'"}]},{source:"/api/admin/:path*",headers:[{key:"Cache-Control",value:"private, no-store"}]}]},
};
export default config;
