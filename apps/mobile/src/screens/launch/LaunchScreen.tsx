import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { colors } from "../../theme/colors";

export function LaunchScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Garajoy</Text>
      <Text style={styles.copy}>Checking your session...</Text>
      <ActivityIndicator color="#ffffff" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  title: {
    fontSize: 30,
    lineHeight: 36,
    color: "#ffffff",
    fontWeight: "700",
    marginTop: 118,
  },
  copy: {
    marginTop: 10,
    color: "rgba(255,255,255,0.84)",
    fontSize: 15,
  },
  loader: {
    marginTop: 22,
  },
});
