const { test } = require("node:test");
const assert = require("node:assert/strict");
const ts = require("typescript");
const fs = require("node:fs");
const path = require("node:path");
const moduleUnderTest = { exports: {} };
const source = fs.readFileSync(
  path.join(__dirname, "../src/services/sellingValidation.ts"),
  "utf8",
);
new Function(
  "exports",
  ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
)(moduleUnderTest.exports);
const { priceCents, postalError, normalizePostal, sellingError } =
  moduleUnderTest.exports;
const valid = {
  title: "Diecast",
  description: "My own car, unopened",
  price: "0.50",
  condition: "NEW",
  postalCode: "V6B 1A1",
  province: "BC",
  shippingSupported: true,
  pickupSupported: false,
  imageCount: 1,
};
test("prices preserve exact cents and reject negative, zero, exponents and excess decimals", () => {
  for (const [input, expected] of [
    ["0.50", 50],
    ["1", 100],
    ["1.01", 101],
    ["250.99", 25099],
    [" 2.10 ", 210],
  ])
    assert.equal(priceCents(input), expected);
  for (const input of [
    "-1",
    "0",
    "0.00",
    "1.34343242",
    "1e2",
    "Infinity",
    "abc",
    "",
    ".",
    "1,00",
  ])
    assert.equal(priceCents(input), null, input);
});
test("Canadian postcode is normalized and must match the chosen province", () => {
  assert.equal(normalizePostal("v6b1a1"), "V6B 1A1");
  assert.equal(postalError("v6b1a1", "BC"), "");
  assert.ok(postalError("V6B 1A1", "ON"));
  assert.ok(postalError("D1D 1D1", "BC"));
  assert.ok(postalError("V6B", "BC"));
  assert.ok(postalError("V6B 1A1", ""));
  assert.equal(postalError("M5V 3L9", "ON"), "");
  assert.equal(postalError("H2X 1Y4", "QC"), "");
});
test("selling requires details, a delivery option and one to ten photos", () => {
  assert.equal(sellingError(valid), "");
  assert.equal(
    sellingError({ ...valid, shippingSupported: false, pickupSupported: true }),
    "",
  );
  for (const patch of [
    { title: " " },
    { description: "" },
    { price: "1.001" },
    { condition: "" },
    { shippingSupported: false, pickupSupported: false },
    { imageCount: 0 },
    { imageCount: 11 },
    { province: "AB" },
  ])
    assert.ok(sellingError({ ...valid, ...patch }), JSON.stringify(patch));
});
