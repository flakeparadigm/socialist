import { expect, test } from "vitest";

import vitestConfig from "../vitest.config.ts";

test("coverage gates server policy/, data/ and services/ at 80% lines with v8", () => {
  const coverage = vitestConfig.test?.coverage;
  expect(coverage?.provider).toBe("v8");
  expect(coverage && "include" in coverage ? coverage.include : undefined).toEqual([
    "apps/server/src/{policy,data,services}/**",
  ]);
  const lines =
    coverage?.thresholds && "lines" in coverage.thresholds ? coverage.thresholds.lines : 0;
  expect(lines).toBeGreaterThanOrEqual(80);
});
