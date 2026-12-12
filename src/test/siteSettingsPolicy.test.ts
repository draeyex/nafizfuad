import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const migrationSql = readFileSync(
  "drizzle/migrations/0001_restrict_public_site_settings.sql",
  "utf8",
);

describe("site settings read policy", () => {
  it("exposes only the website settings to visitors", () => {
    const policy = migrationSql.match(
      /CREATE POLICY "Public can read website settings"[\s\S]*?USING\s*\(key IN \(([^)]+)\)\)/,
    );
    const publicKeys = policy?.[1].match(/'([^']+)'/g)?.map((key) => key.slice(1, -1)) ?? [];

    expect(publicKeys).toEqual(["theme", "navbar", "smooth_scroll", "custom_cursor"]);
  });
});