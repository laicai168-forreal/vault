import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  fetchMobileCurrentUserProfile,
  updateMobileCurrentUserProfile,
} from "../../services/userProfile";
import { colors } from "../../theme/colors";
import { MobileUserProfile } from "../../types/user";

type MeSettingsScreenProps = {
  onBack: () => void;
  onLogout: () => void;
};

function getInitial(value?: string | null) {
  if (!value?.trim()) return "M";
  return value.trim().charAt(0).toUpperCase();
}

export function MeSettingsScreen({ onBack, onLogout }: MeSettingsScreenProps) {
  const [profile, setProfile] = useState<MobileUserProfile | null>(null);
  const [bio, setBio] = useState("");
  const [address, setAddress] = useState("");
  const [age, setAge] = useState("");
  const [messageNotificationsMuted, setMessageNotificationsMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        const current = await fetchMobileCurrentUserProfile();
        if (cancelled) return;

        setProfile(current);
        setBio(current.bio || "");
        setAddress(current.address || "");
        setAge(current.age !== null && current.age !== undefined ? String(current.age) : "");
        setMessageNotificationsMuted(!!current.messageNotificationsMuted);
      } catch (error: any) {
        if (!cancelled) {
          setErrorMessage(error?.message || "Failed to load your settings.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updated = await updateMobileCurrentUserProfile({
        bio: bio.trim() || null,
        address: address.trim() || null,
        age: age.trim() ? Number(age) : null,
        messageNotificationsMuted,
      });

      setProfile(updated);
      setSuccessMessage("Your settings have been updated.");
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to save your settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading your settings...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={12}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable style={styles.backRow} onPress={onBack}>
          <Ionicons name="chevron-back" size={18} color={colors.text} />
          <Text style={styles.backText}>Back</Text>
        </Pressable>

        <Text style={styles.heading}>Settings</Text>
        <Text style={styles.subheading}>
          Manage your profile details, message preference, and session.
        </Text>

        {!!errorMessage && <Text style={styles.errorText}>{errorMessage}</Text>}
        {!!successMessage && <Text style={styles.successText}>{successMessage}</Text>}

        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            {profile?.profileImageUrl ? (
              <Image source={{ uri: profile.profileImageUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarFallbackText}>
                  {getInitial(profile?.username || profile?.email)}
                </Text>
              </View>
            )}
            <View style={styles.profileCopy}>
              <Text style={styles.profileName}>
                {profile?.username || profile?.email || "Collector"}
              </Text>
              <Text style={styles.profileMeta}>
                {profile?.role === "admin" ? "Admin" : "Collector"}
              </Text>
            </View>
          </View>
          <Text style={styles.imageHint}>
            Profile image upload will be added in a later mobile pass.
          </Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Account</Text>

          <Text style={styles.fieldLabel}>Username</Text>
          <View style={styles.readonlyField}>
            <Text style={styles.readonlyValue}>{profile?.username || "—"}</Text>
          </View>

          <Text style={styles.fieldLabel}>Email</Text>
          <View style={styles.readonlyField}>
            <Text style={styles.readonlyValue}>{profile?.email || "—"}</Text>
          </View>

          <Text style={styles.fieldLabel}>Phone</Text>
          <View style={styles.readonlyField}>
            <Text style={styles.readonlyValue}>{profile?.phoneNumber || "—"}</Text>
          </View>

          <Text style={styles.fieldLabel}>Age</Text>
          <TextInput
            style={styles.input}
            value={age}
            onChangeText={setAge}
            placeholder="Optional"
            placeholderTextColor={colors.textMuted}
            keyboardType="number-pad"
          />

          <Text style={styles.fieldLabel}>Address</Text>
          <TextInput
            style={styles.input}
            value={address}
            onChangeText={setAddress}
            placeholder="Optional"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.fieldLabel}>Bio</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={bio}
            onChangeText={setBio}
            placeholder="Tell people about your collection"
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
          />
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text style={styles.switchTitle}>Message notifications</Text>
              <Text style={styles.switchHint}>
                Mute floating message signals while keeping your inbox available.
              </Text>
            </View>
            <Switch
              value={messageNotificationsMuted}
              onValueChange={setMessageNotificationsMuted}
              trackColor={{ false: "#d9d9d9", true: colors.secondarySoft }}
              thumbColor={messageNotificationsMuted ? colors.secondary : "#ffffff"}
            />
          </View>
        </View>

        <Pressable
          style={[styles.saveButton, saving && styles.buttonDisabled]}
          onPress={() => void handleSave()}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.saveButtonText}>Save Settings</Text>
          )}
        </Pressable>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Session</Text>
          <Text style={styles.sessionHint}>
            Sign-out still clears the local mobile session first. Full Cognito sign-out remains a follow-up.
          </Text>
          <Pressable style={styles.logoutButton} onPress={onLogout}>
            <Text style={styles.logoutButtonText}>Log Out</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const shadowCard = {
  shadowColor: "#000000",
  shadowOpacity: 0.06,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 7 },
  elevation: 3,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
  },
  content: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 132,
    gap: 12,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
  },
  backText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  heading: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
  },
  subheading: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  errorText: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 18,
  },
  successText: {
    color: colors.success,
    fontSize: 13,
    lineHeight: 18,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    gap: 12,
    ...shadowCard,
  },
  profileTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#ececec",
  },
  avatarFallback: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  avatarFallbackText: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "700",
  },
  profileCopy: {
    flex: 1,
    gap: 4,
  },
  profileName: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
  },
  profileMeta: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  imageHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    gap: 10,
    ...shadowCard,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  readonlyField: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: "#f7f7f7",
    paddingHorizontal: 14,
    justifyContent: "center",
  },
  readonlyValue: {
    color: colors.text,
    fontSize: 14,
  },
  input: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: "#f7f7f7",
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 14,
  },
  textarea: {
    minHeight: 110,
    paddingTop: 12,
    paddingBottom: 12,
  },
  switchRow: {
    minHeight: 64,
    borderRadius: 16,
    backgroundColor: "#f7f7f7",
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  switchCopy: {
    flex: 1,
    gap: 4,
  },
  switchTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  switchHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  saveButton: {
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  saveButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  sessionHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  logoutButton: {
    minHeight: 46,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  logoutButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 10,
  },
  centerCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
});
