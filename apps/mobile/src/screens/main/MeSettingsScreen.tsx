import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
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
  createMobileProfileImageUpload,
  fetchMobileCurrentUserProfile,
  updateMobileCurrentUserProfile,
} from "../../services/userProfile";
import { registerMobilePush } from "../../services/pushNotifications";
import { LOCATION_COUNTRIES, type LocationCountryCode } from "./settingsLocationData";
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
  const [pushStatus, setPushStatus] = useState("Enable alerts for new chats and delivery quotes on this phone.");
  const [pushBusy, setPushBusy] = useState(false);
  const [profile, setProfile] = useState<MobileUserProfile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [address, setAddress] = useState("");
  const [helperOpen, setHelperOpen] = useState(false);
  const [helperCountry, setHelperCountry] = useState<LocationCountryCode>("CA");
  const [helperRegion, setHelperRegion] = useState("British Columbia");
  const [helperCity, setHelperCity] = useState("");
  const [helperPostalCode, setHelperPostalCode] = useState("");
  const [regionSearch, setRegionSearch] = useState("");
  const [regionPickerOpen, setRegionPickerOpen] = useState(false);
  const [messageNotificationsMuted, setMessageNotificationsMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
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
        setDisplayName(current.username || "");
        setBio(current.bio || "");
        setAddress(current.address || "");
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

  useEffect(() => {
    if (!helperOpen) {
      return;
    }

    const selectedCountry = LOCATION_COUNTRIES.find((country) => country.code === helperCountry);
    if (!selectedCountry) {
      return;
    }

    if (!selectedCountry.regions.some((region) => region === helperRegion)) {
      setHelperRegion(selectedCountry.regions[0] || "");
    }
  }, [helperCountry, helperOpen, helperRegion]);

  const openAddressHelper = () => {
    setErrorMessage(null);

    const trimmed = address.trim();
    const parts = trimmed
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);

    if (!parts.length) {
      setHelperCountry("CA");
      setHelperRegion("British Columbia");
      setHelperCity("");
      setHelperPostalCode("");
      setHelperOpen(true);
      return;
    }

    const matchedCountry =
      LOCATION_COUNTRIES.find(
        (country) =>
          country.label.toLowerCase() === (parts[parts.length - 1] || "").toLowerCase()
      ) || LOCATION_COUNTRIES[0];

    const matchedRegion =
      matchedCountry.regions.find(
        (region) =>
          region.toLowerCase() === (parts.length > 1 ? parts[parts.length - 2] : "").toLowerCase()
      ) || matchedCountry.regions[0];

    setHelperCountry(matchedCountry.code);
    setHelperRegion(matchedRegion);
    setHelperCity(parts[0] || "");
    setHelperPostalCode("");
    setRegionSearch("");
    setRegionPickerOpen(false);
    setHelperOpen(true);
  };

  const applyAddressHelper = () => {
    const selectedCountry = LOCATION_COUNTRIES.find((country) => country.code === helperCountry);
    const composed = [helperCity.trim(), helperRegion.trim(), selectedCountry?.label, helperPostalCode.trim()]
      .filter(Boolean)
      .join(", ");

    setAddress(composed);
    setRegionSearch("");
    setRegionPickerOpen(false);
    setHelperOpen(false);
  };

  const selectedCountry =
    LOCATION_COUNTRIES.find((country) => country.code === helperCountry) || LOCATION_COUNTRIES[0];

  const filteredRegions = selectedCountry.regions.filter((region) =>
    region.toLowerCase().includes(regionSearch.trim().toLowerCase())
  );

  const handleSave = async () => {
    setSaving(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const trimmedDisplayName = displayName.trim();
      const updated = await updateMobileCurrentUserProfile({
        username: trimmedDisplayName || null,
        bio: bio.trim() || null,
        address: address.trim() || null,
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

  const handleChangeProfileImage = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Photo Access Needed",
        "Please allow photo library access to update your profile image."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    const asset = result.assets[0];

    try {
      setUploadingImage(true);

      const upload = await createMobileProfileImageUpload({
        fileName: asset.fileName || `profile-${Date.now()}.jpg`,
        contentType: asset.mimeType || "image/jpeg",
      });

      const fileResponse = await fetch(asset.uri);
      const fileBlob = await fileResponse.blob();

      const uploadResponse = await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": asset.mimeType || "image/jpeg",
        },
        body: fileBlob,
      });

      if (!uploadResponse.ok) {
        throw new Error("Failed to upload the selected image.");
      }

      const updated = await updateMobileCurrentUserProfile({
        pendingProfileImageKey: upload.objectKey,
      });

      setProfile(updated);
      setSuccessMessage("Your profile image has been updated.");
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to update your profile image.");
    } finally {
      setUploadingImage(false);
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
          Manage your public profile details, app preferences, and session.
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
          <Pressable
            style={[styles.imageButton, uploadingImage && styles.buttonDisabled]}
            onPress={() => void handleChangeProfileImage()}
            disabled={uploadingImage}
          >
            {uploadingImage ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <Text style={styles.imageButtonText}>
                {profile?.profileImageUrl ? "Replace Profile Image" : "Add Profile Image"}
              </Text>
            )}
          </Pressable>
          <Text style={styles.imageHint}>
            Choose an image first, then we confirm it directly on your profile.
          </Text>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Account</Text>

          <Text style={styles.fieldLabel}>Display Name</Text>
          <TextInput
            style={styles.input}
            value={displayName}
            onChangeText={setDisplayName}
            placeholder="How your name shows up publicly"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="words"
            maxLength={40}
          />
          <Text style={styles.fieldHint}>
            This is your app display name. It can be different from your login email or phone.
          </Text>

          <Text style={styles.fieldLabel}>Email</Text>
          <View style={styles.readonlyField}>
            <Text style={styles.readonlyValue}>{profile?.email || "—"}</Text>
            <Text style={styles.readonlyHint}>Managed by your sign-in method.</Text>
          </View>

          <Text style={styles.fieldLabel}>Phone</Text>
          <View style={styles.readonlyField}>
            <Text style={styles.readonlyValue}>{profile?.phoneNumber || "—"}</Text>
            <Text style={styles.readonlyHint}>Managed by your sign-in method.</Text>
          </View>

          <Text style={styles.fieldLabel}>Address</Text>
          <TextInput
            style={styles.input}
            value={address}
            onChangeText={setAddress}
            placeholder="City, province, or mailing area"
            placeholderTextColor={colors.textMuted}
          />
          <Pressable style={styles.helperButton} onPress={openAddressHelper}>
            <Ionicons name="location-outline" size={15} color={colors.text} />
            <Text style={styles.helperButtonText}>Use Address Helper</Text>
          </Pressable>
          <Text style={styles.fieldHint}>
            Start with the helper for a cleaner public location. Full map suggestions can plug into this later.
          </Text>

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
          <Text style={styles.switchHint}>{pushStatus}</Text>
          <Pressable style={[styles.saveButton, pushBusy && styles.buttonDisabled]} disabled={pushBusy} onPress={async () => {
            setPushBusy(true);
            try { setPushStatus(await registerMobilePush()); }
            catch (error: any) { setPushStatus(error?.message || "Could not enable notifications. Try again."); }
            finally { setPushBusy(false); }
          }}><Text style={styles.saveButtonText}>{pushBusy ? "Enabling…" : "Enable device notifications"}</Text></Pressable>
          <Pressable onPress={() => void Linking.openSettings()}><Text style={styles.switchTitle}>Open phone notification settings</Text></Pressable>
          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text style={styles.switchTitle}>Mute Notifications</Text>
              <Text style={styles.switchHint}>
                Silence chat and quote notifications after saving. Your inbox stays available.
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

        <Modal
          visible={helperOpen}
          animationType="slide"
          transparent
          onRequestClose={() => setHelperOpen(false)}
        >
          <View style={styles.modalBackdrop}>
            <Pressable style={styles.modalDismissArea} onPress={() => setHelperOpen(false)} />
            <View style={styles.modalSheet}>
              <View style={styles.modalHandle} />
              <Text style={styles.modalTitle}>Address Helper</Text>
              <Text style={styles.modalCopy}>
                Build a cleaner public location now. Place search and map suggestions can plug into this later.
              </Text>

              <Text style={styles.helperLabel}>Country</Text>
              <View style={styles.countryRow}>
                {LOCATION_COUNTRIES.map((country) => {
                  const active = helperCountry === country.code;
                  return (
                    <Pressable
                      key={country.code}
                      style={[styles.countryChip, active && styles.countryChipActive]}
                      onPress={() => setHelperCountry(country.code)}
                    >
                      <Text style={[styles.countryChipText, active && styles.countryChipTextActive]}>
                        {country.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.helperLabel}>Region</Text>
              <Pressable
                style={styles.regionPickerButton}
                onPress={() => setRegionPickerOpen((current) => !current)}
              >
                <View style={styles.regionPickerCopy}>
                  <Text style={styles.regionPickerValue}>{helperRegion || "Select a region"}</Text>
                  <Text style={styles.regionPickerHint}>
                    Search the full {selectedCountry.label} region list
                  </Text>
                </View>
                <Ionicons
                  name={regionPickerOpen ? "chevron-up" : "chevron-forward"}
                  size={16}
                  color={colors.textMuted}
                />
              </Pressable>
              {regionPickerOpen ? (
                <View style={styles.regionPickerPanel}>
                  <TextInput
                    style={styles.input}
                    value={regionSearch}
                    onChangeText={setRegionSearch}
                    placeholder="Search region"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="words"
                  />
                  <ScrollView
                    style={styles.regionList}
                    contentContainerStyle={styles.regionListContent}
                    keyboardShouldPersistTaps="handled"
                    nestedScrollEnabled
                    showsVerticalScrollIndicator={false}
                  >
                    {filteredRegions.map((region) => {
                      const active = helperRegion === region;
                      return (
                        <Pressable
                          key={region}
                          style={[styles.regionListItem, active && styles.regionListItemActive]}
                          onPress={() => {
                            setHelperRegion(region);
                            setRegionSearch("");
                            setRegionPickerOpen(false);
                          }}
                        >
                          <Text
                            style={[
                              styles.regionListItemText,
                              active && styles.regionListItemTextActive,
                            ]}
                          >
                            {region}
                          </Text>
                          {active ? (
                            <Ionicons name="checkmark" size={16} color={colors.text} />
                          ) : null}
                        </Pressable>
                      );
                    })}
                    {!filteredRegions.length ? (
                      <View style={styles.regionEmptyState}>
                        <Text style={styles.regionEmptyStateText}>No matching region found.</Text>
                      </View>
                    ) : null}
                  </ScrollView>
                </View>
              ) : null}

              <Text style={styles.helperLabel}>City</Text>
              <TextInput
                style={styles.input}
                value={helperCity}
                onChangeText={setHelperCity}
                placeholder="Your city (optional)"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="words"
              />

              <Text style={styles.helperLabel}>Postal / ZIP Code</Text>
              <TextInput
                style={styles.input}
                value={helperPostalCode}
                onChangeText={setHelperPostalCode}
                placeholder="Optional"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="characters"
              />

              <View style={styles.previewCard}>
                <Text style={styles.previewLabel}>Preview</Text>
                <Text style={styles.previewValue}>
                  {[helperCity.trim(), helperRegion.trim(),
                    LOCATION_COUNTRIES.find((country) => country.code === helperCountry)?.label,
                    helperPostalCode.trim()]
                    .filter(Boolean)
                    .join(", ") || "City, region, country"}
                </Text>
              </View>

              <View style={styles.modalActions}>
                <Pressable style={styles.modalSecondaryButton} onPress={() => setHelperOpen(false)}>
                  <Text style={styles.modalSecondaryButtonText}>Cancel</Text>
                </Pressable>
                <Pressable style={styles.modalPrimaryButton} onPress={applyAddressHelper}>
                  <Text style={styles.modalPrimaryButtonText}>Use This Address</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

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
  imageButton: {
    minHeight: 44,
    borderRadius: 16,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  imageButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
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
    paddingVertical: 10,
    justifyContent: "center",
    gap: 2,
  },
  readonlyValue: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "600",
  },
  readonlyHint: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  input: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: "#f7f7f7",
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 14,
  },
  fieldHint: {
    marginTop: -2,
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  helperButton: {
    alignSelf: "flex-start",
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.secondarySoft,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  helperButtonText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 15, 15, 0.22)",
    justifyContent: "flex-end",
  },
  modalDismissArea: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 28,
    gap: 12,
  },
  modalHandle: {
    alignSelf: "center",
    width: 44,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#d8d8d8",
  },
  modalTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
  },
  modalCopy: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  helperLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  countryRow: {
    flexDirection: "row",
    gap: 10,
  },
  countryChip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: "#f4f4f4",
    alignItems: "center",
    justifyContent: "center",
  },
  countryChipActive: {
    backgroundColor: colors.secondary,
  },
  countryChipText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  countryChipTextActive: {
    color: colors.text,
  },
  regionPickerButton: {
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: "#f7f7f7",
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  regionPickerCopy: {
    flex: 1,
    gap: 2,
  },
  regionPickerPanel: {
    gap: 8,
  },
  regionPickerValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },
  regionPickerHint: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  regionList: {
    maxHeight: 340,
  },
  regionListContent: {
    gap: 6,
    paddingBottom: 4,
  },
  regionListItem: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: "#f7f7f7",
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  regionListItemActive: {
    backgroundColor: colors.secondarySoft,
    borderWidth: 1,
    borderColor: colors.secondary,
  },
  regionListItemText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
    flex: 1,
  },
  regionListItemTextActive: {
    color: colors.text,
  },
  regionEmptyState: {
    minHeight: 78,
    borderRadius: 16,
    backgroundColor: "#f7f7f7",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  regionEmptyStateText: {
    color: colors.textMuted,
    fontSize: 13,
    textAlign: "center",
  },
  previewCard: {
    backgroundColor: "#f7f7f7",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  previewLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  previewValue: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
  },
  modalActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  modalSecondaryButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: "#f4f4f4",
    alignItems: "center",
    justifyContent: "center",
  },
  modalSecondaryButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  modalPrimaryButton: {
    flex: 1.35,
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  modalPrimaryButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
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
