import assert from "node:assert/strict";
import { test } from "node:test";

import { isPublicProduct } from "../packages/shared/public-product-safety.mjs";

test("explicit test products are excluded from public and purchase flows", () => {
  assert.equal(
    isPublicProduct({
      name: "Engineer Bright Mobile Phone",
      blurb: "This is a Test Product, don't purchase",
    }),
    false,
  );
  assert.equal(isPublicProduct({ name: "Sample listing", blurb: "Do not purchase." }), false);
  assert.equal(isPublicProduct({ name: "Demo phone", blurb: "This is not for sale." }), true);
});

test("ordinary catalogue entries remain publicly eligible", () => {
  assert.equal(
    isPublicProduct({
      name: "Premium Sneakers",
      blurb: "Full-grain leather uppers on a cushioned sole.",
    }),
    true,
  );
  assert.equal(isPublicProduct(null), false);
});
