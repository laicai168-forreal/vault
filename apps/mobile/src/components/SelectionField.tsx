import { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "../theme/colors";
export function SelectionField({
  label,
  value,
  options,
  onChange,
  disabled = false,
}: {
  label: string;
  value: string;
  options: ReadonlyArray<{ value: string; label: string }>;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={disabled}
        style={styles.field}
        onPress={() => setOpen(true)}
      >
        <Text style={styles.value}>
          {options.find((x) => x.value === value)?.label || "Choose…"}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.primary} />
      </Pressable>
      <Modal
        transparent
        visible={open}
        animationType="slide"
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.overlay}>
          <Pressable
            accessibilityLabel="Close choices"
            style={styles.backdrop}
            onPress={() => setOpen(false)}
          />
          <View style={styles.sheet}>
            <View style={styles.heading}>
              <Text style={styles.title}>{label}</Text>
              <Pressable
                accessibilityLabel="Close choices"
                onPress={() => setOpen(false)}
                hitSlop={12}
              >
                <Ionicons name="close" size={24} color={colors.primary} />
              </Pressable>
            </View>
            <ScrollView>
              {options.map((item) => (
                <Pressable
                  key={item.value}
                  style={styles.option}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: item.value === value }}
                  onPress={() => {
                    onChange(item.value);
                    setOpen(false);
                  }}
                >
                  <Text style={styles.value}>{item.label}</Text>
                  {item.value === value && (
                    <Ionicons
                      name="checkmark"
                      size={21}
                      color={colors.primary}
                    />
                  )}
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}
const styles = StyleSheet.create({
  wrap: { marginBottom: 16 },
  label: { fontWeight: "600", color: colors.text, marginBottom: 8 },
  field: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.borderSoft,
    borderRadius: 12,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 48,
  },
  value: { fontSize: 16, color: colors.text },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,.35)",
  },
  backdrop: { flex: 1 },
  sheet: {
    backgroundColor: colors.surface,
    padding: 20,
    paddingBottom: 35,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "75%",
  },
  heading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  title: { fontSize: 20, fontWeight: "700", color: colors.text },
  option: {
    minHeight: 52,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSoft,
  },
});
