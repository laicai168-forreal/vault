import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";

import { removeCarFromCollection } from "../../services/collectionActions";
import {
  deleteMobileCollectionEntry,
  fetchMobileCollectionByCar,
  fetchMobileCollectionMetadata,
  upsertMobileCollectionEntries,
} from "../../services/collectionManager";
import { getMobileCarImageUrl } from "../../services/carCatalog";
import { colors } from "../../theme/colors";
import {
  MobileCollectionByCarResponse,
  MobileCollectionEntry,
  MobileCollectionStorageLocation,
} from "../../types/collection";

type MeCollectionManageScreenProps = {
  carId: string;
  onBack: () => void;
};

function normalizeEntry(entry?: MobileCollectionEntry): MobileCollectionEntry {
  return {
    itemId: entry?.itemId || undefined,
    carId: entry?.carId || undefined,
    condition: entry?.condition || "UNKNOWN",
    purchasePrice: entry?.purchasePrice ?? null,
    purchasedAt: entry?.purchasedAt || null,
    photos: entry?.photos || [],
    createdAt: entry?.createdAt || null,
    attributes: entry?.attributes || {},
    count: entry?.count ?? 1,
    updatedAt: entry?.updatedAt || null,
    isPublished: !!entry?.isPublished,
    notes: entry?.notes || "",
    storageLocation: entry?.storageLocation || null,
  };
}

function emptyEntry(carId: string): MobileCollectionEntry {
  return normalizeEntry({
    carId,
    condition: "UNKNOWN",
    count: 1,
    isPublished: false,
    notes: "",
  });
}

function serializeEntries(entries: MobileCollectionEntry[]) {
  return JSON.stringify(
    entries.map((entry) => ({
      itemId: entry.itemId || undefined,
      carId: entry.carId || undefined,
      condition: entry.condition || "UNKNOWN",
      purchasePrice: entry.purchasePrice ?? null,
      purchasedAt: entry.purchasedAt || null,
      photos: entry.photos || [],
      attributes: entry.attributes || {},
      count: entry.count ?? 1,
      isPublished: !!entry.isPublished,
      notes: entry.notes || "",
      storageLocation: entry.storageLocation
        ? {
            id: entry.storageLocation.id || undefined,
            name: entry.storageLocation.name || undefined,
          }
        : null,
    }))
  );
}

export function MeCollectionManageScreen({
  carId,
  onBack,
}: MeCollectionManageScreenProps) {
  const [collection, setCollection] = useState<MobileCollectionByCarResponse | null>(null);
  const [entries, setEntries] = useState<MobileCollectionEntry[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [conditionTypes, setConditionTypes] = useState<string[]>([]);
  const [locations, setLocations] = useState<MobileCollectionStorageLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedEntry = entries[selectedIndex] || null;
  const imageUrl =
    getMobileCarImageUrl(collection?.car?.images?.[0]?.s3_url as string | undefined, 500) ||
    undefined;

  const storageLocationValue =
    selectedEntry?.storageLocation?.name ||
    locations.find((location) => location.id === selectedEntry?.storageLocation?.id)?.name ||
    "";

  const hasUnsavedChanges = useMemo(() => {
    if (!collection) {
      return false;
    }

    return serializeEntries(entries) !== serializeEntries((collection.items || []).map(normalizeEntry));
  }, [collection, entries]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        const [detail, metadata] = await Promise.all([
          fetchMobileCollectionByCar(carId),
          fetchMobileCollectionMetadata(),
        ]);

        if (cancelled) return;

        setCollection(detail);
        setEntries((detail.items || []).map((entry) => normalizeEntry(entry)));
        setSelectedIndex(0);
        setConditionTypes(metadata.conditionTypes || []);
        setLocations(metadata.locations || []);
      } catch (error: any) {
        if (!cancelled) {
          setErrorMessage(error?.message || "Failed to load this collection.");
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
  }, [carId]);

  const updateSelectedEntry = (patch: Partial<MobileCollectionEntry>) => {
    setEntries((current) =>
      current.map((entry, index) =>
        index === selectedIndex
          ? normalizeEntry({
              ...entry,
              ...patch,
            })
          : entry
      )
    );
  };

  const handleAddEntry = () => {
    setEntries((current) => {
      const next = [...current, emptyEntry(carId)];
      setSelectedIndex(next.length - 1);
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMessage(null);

    try {
      const payload = entries.map((entry) => ({
        itemId: entry.itemId || undefined,
        carId,
        condition: entry.condition || "UNKNOWN",
        purchasePrice:
          entry.purchasePrice === null || entry.purchasePrice === undefined
            ? null
            : Number(entry.purchasePrice),
        purchasedAt: entry.purchasedAt || null,
        photos: entry.photos || [],
        attributes: entry.attributes || {},
        count: entry.count ?? 1,
        notes: entry.notes || null,
        isPublished: !!entry.isPublished,
        storageLocation:
          entry.storageLocation?.name || entry.storageLocation?.id
            ? {
                id: entry.storageLocation?.id || undefined,
                name: entry.storageLocation?.name || undefined,
              }
            : undefined,
      }));

      await upsertMobileCollectionEntries(payload);
      const refreshed = await fetchMobileCollectionByCar(carId);
      setCollection(refreshed);
      setEntries((refreshed.items || []).map((entry) => normalizeEntry(entry)));
      setSelectedIndex(0);
      Alert.alert("Saved", "Your collection changes were saved.");
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to save this collection.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCurrent = async () => {
    if (!selectedEntry) return;

    if (!selectedEntry.itemId) {
      setEntries((current) => current.filter((_, index) => index !== selectedIndex));
      setSelectedIndex((current) => Math.max(0, current - 1));
      return;
    }

    setDeleting(true);
    setErrorMessage(null);

    try {
      await deleteMobileCollectionEntry(carId, selectedEntry.itemId);
      const refreshed = await fetchMobileCollectionByCar(carId);
      setCollection(refreshed);
      setEntries((refreshed.items || []).map((entry) => normalizeEntry(entry)));
      setSelectedIndex(0);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to delete this entry.");
    } finally {
      setDeleting(false);
    }
  };

  const handleRemoveWholeCar = async () => {
    setDeleting(true);
    setErrorMessage(null);

    try {
      await removeCarFromCollection(carId);
      Alert.alert("Removed", "This car was removed from your collection.");
      onBack();
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to remove this car from your collection.");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading collection...</Text>
      </View>
    );
  }

  if (errorMessage && !collection) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load collection</Text>
        <Text style={styles.centerCopy}>{errorMessage}</Text>
      </View>
    );
  }

  if (!collection) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Collection unavailable</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Pressable style={styles.backRow} onPress={onBack}>
        <Ionicons name="chevron-back" size={18} color={colors.text} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      <View style={styles.heroCard}>
        <View style={styles.heroImageFrame}>
          {imageUrl ? (
            <Image source={{ uri: imageUrl }} style={styles.heroImage} />
          ) : (
            <View style={styles.heroImageFallback}>
              <Text style={styles.heroImageFallbackText}>No Image</Text>
            </View>
          )}
        </View>
        <View style={styles.heroCopy}>
          <Text style={styles.heroBrand}>{collection.car.brand || "Collection"}</Text>
          <Text style={styles.heroTitle}>{collection.car.title || "Untitled car"}</Text>
          {!!collection.car.originalId && (
            <Text style={styles.heroMeta}>{collection.car.originalId}</Text>
          )}
          <Text style={styles.heroSubmeta}>{entries.length} saved entr{entries.length === 1 ? "y" : "ies"}</Text>
        </View>
      </View>

      {!!errorMessage && <Text style={styles.inlineError}>{errorMessage}</Text>}

      <View style={styles.entryTabsRow}>
        {entries.map((entry, index) => (
          <Pressable
            key={entry.itemId || `draft-${index}`}
            style={[
              styles.entryTab,
              index === selectedIndex && styles.entryTabActive,
            ]}
            onPress={() => setSelectedIndex(index)}
          >
            <Text
              style={[
                styles.entryTabText,
                index === selectedIndex && styles.entryTabTextActive,
              ]}
            >
              Entry {index + 1}
            </Text>
          </Pressable>
        ))}
        <Pressable style={styles.addEntryTab} onPress={handleAddEntry}>
          <Ionicons name="add" size={16} color={colors.secondaryDark} />
          <Text style={styles.addEntryTabText}>Add</Text>
        </Pressable>
      </View>

      {selectedEntry ? (
        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>Condition</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.conditionsWrap}
          >
            {(conditionTypes.length ? conditionTypes : ["UNKNOWN"]).map((value) => (
              <Pressable
                key={value}
                style={[
                  styles.conditionChip,
                  selectedEntry.condition === value && styles.conditionChipActive,
                ]}
                onPress={() => updateSelectedEntry({ condition: value })}
              >
                <Text
                  style={[
                    styles.conditionChipText,
                    selectedEntry.condition === value && styles.conditionChipTextActive,
                  ]}
                >
                  {value}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.inlineRow}>
            <View style={styles.inlineField}>
              <Text style={styles.fieldLabel}>Count</Text>
              <TextInput
                style={styles.input}
                value={String(selectedEntry.count ?? 1)}
                onChangeText={(value) =>
                  updateSelectedEntry({
                    count: value ? Math.max(1, Number(value) || 1) : 1,
                  })
                }
                keyboardType="number-pad"
              />
            </View>
            <View style={styles.inlineField}>
              <Text style={styles.fieldLabel}>Purchase Price</Text>
              <TextInput
                style={styles.input}
                value={
                  selectedEntry.purchasePrice === null || selectedEntry.purchasePrice === undefined
                    ? ""
                    : String(selectedEntry.purchasePrice)
                }
                onChangeText={(value) =>
                  updateSelectedEntry({
                    purchasePrice: value ? Number(value) || null : null,
                  })
                }
                keyboardType="decimal-pad"
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Purchase Date</Text>
          <TextInput
            style={styles.input}
            value={selectedEntry.purchasedAt || ""}
            onChangeText={(value) => updateSelectedEntry({ purchasedAt: value })}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.fieldLabel}>Storage Location</Text>
          <TextInput
            style={styles.input}
            value={storageLocationValue}
            onChangeText={(value) =>
              updateSelectedEntry({
                storageLocation: value
                  ? {
                      id:
                        locations.find((location) => location.name === value)?.id ||
                        selectedEntry.storageLocation?.id,
                      name: value,
                    }
                  : null,
              })
            }
            placeholder="Shelf, case, box..."
            placeholderTextColor={colors.textMuted}
          />

          <Text style={styles.fieldLabel}>Notes</Text>
          <TextInput
            style={[styles.input, styles.textarea]}
            value={selectedEntry.notes || ""}
            onChangeText={(value) => updateSelectedEntry({ notes: value })}
            placeholder="Add any notes about this entry"
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
          />

          <View style={styles.switchRow}>
            <View style={styles.switchCopy}>
              <Text style={styles.fieldLabel}>Show in public collection</Text>
              <Text style={styles.switchHint}>Turn on if you want this entry visible publicly.</Text>
            </View>
            <Switch
              value={!!selectedEntry.isPublished}
              onValueChange={(value) => updateSelectedEntry({ isPublished: value })}
              trackColor={{ false: "#d9d9d9", true: colors.secondarySoft }}
              thumbColor={selectedEntry.isPublished ? colors.secondary : "#ffffff"}
            />
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              style={[styles.secondaryButton, deleting && styles.buttonDisabled]}
              onPress={() => void handleDeleteCurrent()}
              disabled={deleting}
            >
              <Text style={styles.secondaryButtonText}>
                {entries.length === 1 ? "Delete Entry" : "Delete This Entry"}
              </Text>
            </Pressable>
            <Pressable
              style={[
                styles.primaryButton,
                (saving || deleting || !hasUnsavedChanges) && styles.buttonDisabled,
              ]}
              onPress={() => void handleSave()}
              disabled={saving || deleting || !hasUnsavedChanges}
            >
              {saving ? (
                <ActivityIndicator size="small" color={colors.text} />
              ) : (
                <Text style={styles.primaryButtonText}>Save Changes</Text>
              )}
            </Pressable>
          </View>

          {entries.length === 1 ? (
            <Pressable
              style={[styles.removeCarButton, deleting && styles.buttonDisabled]}
              onPress={() => void handleRemoveWholeCar()}
              disabled={deleting}
            >
              <Text style={styles.removeCarButtonText}>Remove Car From Collection</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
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
  content: {
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 132,
    gap: 12,
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 10,
  },
  centerTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
  },
  centerCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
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
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 14,
    flexDirection: "row",
    gap: 14,
    ...shadowCard,
  },
  heroImageFrame: {
    width: 96,
    height: 96,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#ececec",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  heroImageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  heroImageFallbackText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  heroCopy: {
    flex: 1,
    justifyContent: "center",
    gap: 4,
  },
  heroBrand: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  heroTitle: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "700",
  },
  heroMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  heroSubmeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 19,
  },
  entryTabsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  entryTab: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  entryTabActive: {
    backgroundColor: colors.secondary,
  },
  entryTabText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  entryTabTextActive: {
    color: colors.text,
  },
  addEntryTab: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
    backgroundColor: colors.secondarySoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  addEntryTabText: {
    color: colors.secondaryDark,
    fontSize: 12,
    fontWeight: "700",
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 14,
    gap: 10,
    ...shadowCard,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  conditionsWrap: {
    gap: 8,
    paddingRight: 12,
  },
  conditionChip: {
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  conditionChipActive: {
    backgroundColor: colors.secondarySoft,
  },
  conditionChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  conditionChipTextActive: {
    color: colors.secondaryDark,
  },
  inlineRow: {
    flexDirection: "row",
    gap: 10,
  },
  inlineField: {
    flex: 1,
    gap: 8,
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
    minHeight: 54,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  switchCopy: {
    flex: 1,
    gap: 4,
  },
  switchHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  secondaryButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  primaryButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 16,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  removeCarButton: {
    minHeight: 44,
    borderRadius: 16,
    backgroundColor: "#f7e0e0",
    alignItems: "center",
    justifyContent: "center",
  },
  removeCarButtonText: {
    color: "#9b2c2c",
    fontSize: 13,
    fontWeight: "700",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
