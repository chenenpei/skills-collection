import { describe, it, expect } from "vitest";
import path from "node:path";
import fs from "node:fs/promises";
import os from "node:os";
import { parse as parseYaml } from "yaml";
import { landmineCommand } from "../../src/cli.js";

describe("landmineCommand", () => {
  it("computes quality track landmine at 70% of bull mean", async () => {
    const fixture = path.resolve(import.meta.dirname, "../fixtures/audit-summary.yaml");
    const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "landmine-"));
    const outFile = path.join(outDir, "landmines.yaml");
    const specDir = path.resolve(import.meta.dirname, "../../src/policy");

    await landmineCommand({
      specDir,
      from: fixture,
      output: outFile,
      quarter: "2026-Q2",
    });

    const doc = parseYaml(await fs.readFile(outFile, "utf8")) as {
      quarter: string;
      landmines: Array<{
        landmine_price: number;
        formula_slug: string;
        ticker: string;
        expiry?: string;
        notes?: string;
      }>;
    };
    expect(doc.quarter).toBe("2026-Q2");
    expect(doc.landmines[0]?.ticker).toBe("600519");
    expect(doc.landmines[0]?.landmine_price).toBeCloseTo(1800 * 0.7);
    expect(doc.landmines[0]?.formula_slug).toBe("landmine_quality_bull_mean_70pct");
    expect(doc.landmines[0]).not.toHaveProperty("expiry");
    expect(doc.landmines[0]).not.toHaveProperty("notes");
  });

  it("computes mispricing track as min of 85% spot and 70% bull mean", async () => {
    const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "landmine-"));
    const auditFile = path.join(outDir, "audit-summary.yaml");
    const outFile = path.join(outDir, "landmines.yaml");
    const specDir = path.resolve(import.meta.dirname, "../../src/policy");

    await fs.writeFile(
      auditFile,
      `quarter: 2026-Q2
shortlist_for_landmine:
  - ticker: "AAPL"
    market: US
    passed_track: mispricing
    fair_value_bull_mean: 200
    current_price: 180
    currency: USD
`,
      "utf8"
    );

    await landmineCommand({
      specDir,
      from: auditFile,
      output: outFile,
    });

    const doc = parseYaml(await fs.readFile(outFile, "utf8")) as {
      landmines: Array<{ landmine_price: number; formula_slug: string }>;
    };
    expect(doc.landmines[0]?.landmine_price).toBeCloseTo(Math.min(180 * 0.85, 200 * 0.7));
    expect(doc.landmines[0]?.formula_slug).toBe("landmine_mispricing_min_discount");
  });

  it("applies discount factors configured in landmine.yaml", async () => {
    const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "landmine-policy-"));
    try {
      const policyDir = path.join(outDir, "policy");
      await fs.mkdir(policyDir, { recursive: true });
      await fs.writeFile(
        path.join(policyDir, "landmine.yaml"),
        `formulas:
  quality_track:
    slug: custom_quality
    discount_factor: 0.60
  mispricing_track:
    slug: custom_mispricing
    discount_factor: 0.65
    spot_discount_factor: 0.80
`,
        "utf8",
      );
      const auditFile = path.join(outDir, "audit-summary.yaml");
      const outFile = path.join(outDir, "landmines.yaml");
      await fs.writeFile(
        auditFile,
        `quarter: 2026-Q4
shortlist_for_landmine:
  - ticker: "600519"
    market: CN
    passed_track: quality
    fair_value_bull_mean: 1000
  - ticker: "AAPL"
    market: US
    passed_track: mispricing
    fair_value_bull_mean: 200
    current_price: 150
`,
        "utf8",
      );
      await landmineCommand({ specDir: policyDir, from: auditFile, output: outFile });
      const doc = parseYaml(await fs.readFile(outFile, "utf8")) as {
        landmines: Array<{
          ticker: string;
          landmine_price: number;
          basis: string;
          formula_slug: string;
          current_price?: number;
        }>;
      };
      expect(doc.landmines[0]).toMatchObject({
        ticker: "600519",
        landmine_price: 600,
        basis: "custom_quality",
        formula_slug: "custom_quality",
      });
      expect(doc.landmines[0]).not.toHaveProperty("current_price");
      expect(doc.landmines[1]).toMatchObject({
        ticker: "AAPL",
        landmine_price: 120,
        basis: "custom_mispricing",
        formula_slug: "custom_mispricing",
        current_price: 150,
      });
    } finally {
      await fs.rm(outDir, { recursive: true, force: true });
    }
  });

  it.each([
    ["empty YAML", "", /YAML mapping/],
    ["missing ticker", "shortlist_for_landmine:\n  - market: CN\n    fair_value_bull_mean: 100\n", /ticker must be a non-empty string/],
    ["invalid market", "shortlist_for_landmine:\n  - ticker: BAD0\n    market: HK\n    fair_value_bull_mean: 100\n", /BAD0.*market must be CN or US/],
    ["missing fair_value_bull_mean", "shortlist_for_landmine:\n  - ticker: BAD1\n    market: CN\n    passed_track: quality\n", /BAD1.*fair_value_bull_mean/],
    ["negative current_price", "shortlist_for_landmine:\n  - ticker: BAD2\n    market: US\n    passed_track: mispricing\n    fair_value_bull_mean: 100\n    current_price: -5\n", /BAD2.*current_price/],
    ["mispricing without current_price", "shortlist_for_landmine:\n  - ticker: BAD3\n    market: US\n    passed_track: mispricing\n    fair_value_bull_mean: 100\n", /BAD3.*requires current_price/],
  ])("rejects invalid input: %s", async (_label, yaml, pattern) => {
    const outDir = await fs.mkdtemp(path.join(os.tmpdir(), "landmine-invalid-"));
    try {
      const auditFile = path.join(outDir, "audit-summary.yaml");
      await fs.writeFile(auditFile, yaml, "utf8");
      await expect(
        landmineCommand({
          specDir: path.resolve(import.meta.dirname, "../../src/policy"),
          from: auditFile,
          output: path.join(outDir, "landmines.yaml"),
        }),
      ).rejects.toThrow(pattern);
    } finally {
      await fs.rm(outDir, { recursive: true, force: true });
    }
  });
});
