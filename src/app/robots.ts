import type { MetadataRoute } from "next";

// Private team dashboard: never index.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
