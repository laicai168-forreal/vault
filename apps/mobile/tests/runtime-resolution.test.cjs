const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");
const app = path.resolve(__dirname, "..");
const config = require("../metro.config");
const appReact = require(
  require.resolve("react/package.json", { paths: [app] }),
);
const nativeRoot = path.dirname(
  require.resolve("react-native/package.json", { paths: [app] }),
);

test("mobile React matches the production native renderer exactly", () => {
  const renderer = fs.readFileSync(
    path.join(
      nativeRoot,
      "Libraries/Renderer/implementations/ReactNativeRenderer-prod.js",
    ),
    "utf8",
  );
  const expected = renderer.match(
    /if \("([^"]+)" !== isomorphicReactPackageVersion\)/,
  )?.[1];
  assert.ok(expected, "Renderer version guard must be detected");
  assert.equal(appReact.version, expected);
});

test("React resolves to the same app copy even from hoisted native and Expo modules", () => {
  const origins = [
    path.join(app, "App.tsx"),
    path.join(nativeRoot, "index.js"),
    require.resolve("expo/package.json", { paths: [app] }),
    require.resolve("@expo/vector-icons/package.json", { paths: [app] }),
  ];
  for (const originModulePath of origins) {
    for (const name of [
      "react",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
    ]) {
      const context = {
        originModulePath,
        resolveRequest: (_ctx, target) => ({
          type: "sourceFile",
          filePath: target,
        }),
      };
      const result = config.resolver.resolveRequest(context, name, "ios");
      assert.equal(
        result.filePath,
        require.resolve(name, { paths: [app] }),
        `${originModulePath}: ${name}`,
      );
    }
  }
});

test("non-React requests keep the normal Expo resolver", () => {
  const context = {
    resolveRequest: (_ctx, target, platform) => ({ target, platform }),
  };
  assert.deepEqual(
    config.resolver.resolveRequest(context, "expo-image-picker", "ios"),
    { target: "expo-image-picker", platform: "ios" },
  );
});
