const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const upstreamResolveRequest = config.resolver.resolveRequest;

// Hoisted Expo/RN dependencies otherwise find the workspace's React instead of
// the app's exact renderer-compatible version. Pin React and all its entry points.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const target =
    moduleName === "react" || moduleName.startsWith("react/")
      ? require.resolve(moduleName, { paths: [__dirname] })
      : moduleName;
  return upstreamResolveRequest
    ? upstreamResolveRequest(context, target, platform)
    : context.resolveRequest(context, target, platform);
};

module.exports = config;
