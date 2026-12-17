import { expect, test } from "vitest";

import * as shared from "./index.ts";

test("the shared package entry point loads", () => {
  expect(shared).toBeTypeOf("object");
});
