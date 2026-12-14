import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, StatusBar, StyleSheet, View } from "react-native";
import {
  SafeAreaProvider,
  SafeAreaView,
} from "react-native-safe-area-context";

import { AuthStack } from "./src/screens/auth/AuthStack";
import { LaunchScreen } from "./src/screens/launch/LaunchScreen";
import { MainAppShell, MainTabKey } from "./src/screens/main/MainAppShell";
import {
  establishSession,
  invalidateSession,
  restoreSession,
  subscribeToSessionInvalidation,
  SessionExpiredError,
} from "./src/services/sessionManager";
import { unregisterMobilePush } from "./src/services/pushNotifications";
import { ApiError } from "./src/services/apiClient";
import { bootstrapCurrentUser } from "./src/services/userBootstrap";
import { colors } from "./src/theme/colors";
import { AuthSession } from "./src/types/auth";

type RootMode = "launch" | "auth" | "main";

const MIN_LAUNCH_SCREEN_MS = 900;

export default function App() {
  const [rootMode, setRootMode] = useState<RootMode>("launch");
  const [activeTab, setActiveTab] = useState<MainTabKey>("cars");
  const logoProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    return subscribeToSessionInvalidation(() => {
      void unregisterMobilePush();
      setActiveTab("cars");
      setRootMode("auth");
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    const launchStartedAt = Date.now();

    const resolveRootMode = async (): Promise<RootMode> => {
      try {
        const session = await restoreSession();
        if (!session) {
          await unregisterMobilePush();
          return "auth";
        }

        await bootstrapCurrentUser(session.idToken);

        return "main";
      } catch (error) {
        const isUnauthorized =
          error instanceof SessionExpiredError ||
          (error instanceof ApiError && error.status === 401);

        if (isUnauthorized) {
          await invalidateSession();
          return "auth";
        }

        // Preserve a valid stored session during temporary backend/network errors.
        return "main";
      }
    };

    const launch = async () => {
      const nextMode = await resolveRootMode();
      const elapsed = Date.now() - launchStartedAt;
      const remaining = Math.max(0, MIN_LAUNCH_SCREEN_MS - elapsed);
      if (remaining > 0) {
        await new Promise((resolve) => setTimeout(resolve, remaining));
      }

      if (!cancelled) {
        if (nextMode === "main") {
          setActiveTab("cars");
        }
        setRootMode(nextMode);
      }
    };

    void launch();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (rootMode === "auth") {
      Animated.timing(logoProgress, {
        toValue: 1,
        duration: 520,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }

    if (rootMode === "launch") {
      logoProgress.setValue(0);
    }
  }, [logoProgress, rootMode]);

  const content = useMemo(() => {
    if (rootMode === "launch") {
      return <LaunchScreen />;
    }

    if (rootMode === "auth") {
      return (
        <AuthStack
          onScreenChange={(nextScreen) => {
            Animated.timing(logoProgress, {
              toValue: nextScreen === "login" ? 1 : 1.08,
              duration: 240,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }).start();
          }}
          onLoginSuccess={async (session: AuthSession) => {
            await bootstrapCurrentUser(session.idToken);
            await establishSession(session);
            setActiveTab("cars");
            setRootMode("main");
          }}
        />
      );
    }

    return (
      <MainAppShell
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onLogout={() => {
          void unregisterMobilePush().finally(() => invalidateSession());
        }}
      />
    );
  }, [activeTab, rootMode]);

  return (
    <SafeAreaProvider>
      <SafeAreaView
        edges={rootMode === "main" ? ["top"] : ["top", "bottom"]}
        style={[
          styles.safeArea,
          rootMode === "launch"
            ? styles.safeAreaLaunch
            : rootMode === "main"
              ? styles.safeAreaMain
              : styles.safeAreaDefault,
        ]}
      >
        <StatusBar
          barStyle={rootMode === "launch" ? "light-content" : "dark-content"}
        />
        <View style={styles.container}>{content}</View>
        {(rootMode === "launch" || rootMode === "auth") && (
          <View pointerEvents="none" style={styles.transitionLogoWrap}>
            <Animated.Image
              source={require("./assets/brand/garajoy-monochrome.png")}
              resizeMode="contain"
              style={[
                styles.transitionLogo,
                rootMode === "launch"
                  ? styles.transitionLogoLight
                  : styles.transitionLogoDark,
                {
                  transform: [
                    {
                      translateY: logoProgress.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -260],
                      }),
                    },
                    {
                      scale: logoProgress.interpolate({
                        inputRange: [0, 1, 1.08],
                        outputRange: [1, 0.72, 0.58],
                      }),
                    },
                  ],
                  opacity: logoProgress.interpolate({
                    inputRange: [0, 1, 1.08],
                    outputRange: [1, 1, 0],
                  }),
                },
              ]}
            />
          </View>
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  safeAreaLaunch: {
    backgroundColor: "#1f1f1f",
  },
  safeAreaDefault: {
    backgroundColor: "#f3f3f3",
  },
  safeAreaMain: {
    backgroundColor: colors.surfaceMuted,
  },
  container: {
    flex: 1,
  },
  transitionLogoWrap: {
    ...StyleSheet.absoluteFillObject,
  },
  transitionLogo: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 96,
    height: 96,
    marginLeft: -48,
    marginTop: -48,
  },
  transitionLogoLight: {
    tintColor: "#ffffff",
  },
  transitionLogoDark: {
    tintColor: colors.primary,
  },
});
