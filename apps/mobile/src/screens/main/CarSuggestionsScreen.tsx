import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  ListRenderItem,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { fetchMobileCarChangeRequests } from "../../services/carChangeRequests";
import { colors } from "../../theme/colors";
import { MobileCarChangeRequestItem } from "../../types/carChangeRequest";

type CarSuggestionsScreenProps = {
  onBack: () => void;
  onAddMissingCar: () => void;
  onEditSuggestion?: (requestId: string) => void;
};

function formatStatus(status: string) {
  if (status === "approved") return "Approved";
  if (status === "rejected") return "Rejected";
  return "Pending";
}

export function CarSuggestionsScreen({
  onBack,
  onAddMissingCar,
  onEditSuggestion,
}: CarSuggestionsScreenProps) {
  const [items, setItems] = useState<MobileCarChangeRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void fetchMobileCarChangeRequests({ limit: 30, offset: 0 })
      .then((response) => {
        if (!cancelled) {
          setItems(response || []);
        }
      })
      .catch((error: any) => {
        if (!cancelled) {
          setErrorMessage(error?.message || "Failed to load your suggestions.");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const renderItem: ListRenderItem<MobileCarChangeRequestItem> = ({ item }) => {
    const title =
      String(item.payload?.title || "").trim() ||
      item.car_title ||
      "Untitled request";
    const brand = String(item.payload?.brand || "").trim();

    return (
      <View style={styles.card}>
        <View style={styles.cardTopRow}>
          <Text style={styles.cardTitle} numberOfLines={2}>
            {title}
          </Text>
          <View
            style={[
              styles.statusBadge,
              item.status === "approved"
                ? styles.statusApproved
                : item.status === "rejected"
                  ? styles.statusRejected
                  : styles.statusPending,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                item.status === "approved"
                  ? styles.statusTextApproved
                  : item.status === "rejected"
                    ? styles.statusTextRejected
                    : styles.statusTextPending,
              ]}
            >
              {formatStatus(item.status)}
            </Text>
          </View>
        </View>
        {!!brand && <Text style={styles.cardMeta}>{brand}</Text>}
        <Text style={styles.cardMeta}>
          Submitted {new Date(item.created_at).toLocaleDateString()}
        </Text>
        {item.review_notes ? (
          <Text style={styles.cardNotes} numberOfLines={3}>
            Review note: {item.review_notes}
          </Text>
        ) : null}
        {item.status === "pending" && (
          <Pressable
            style={styles.editButton}
            onPress={() => onEditSuggestion?.(item.id)}
          >
            <Text style={styles.editButtonText}>Edit Suggestion</Text>
          </Pressable>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.stateCopy}>Loading your suggestions...</Text>
      </View>
    );
  }

  if (errorMessage) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.stateTitle}>Could not load suggestions</Text>
        <Text style={styles.stateCopy}>{errorMessage}</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View style={styles.listHeader}>
          <Pressable style={styles.backRow} onPress={onBack}>
            <Text style={styles.backText}>Back to Cars</Text>
          </Pressable>
          <Text style={styles.heading}>My Suggestions</Text>
          <Text style={styles.subheading}>
            Review the car changes and missing-car submissions you have sent for admin review.
          </Text>
          <Pressable style={styles.addButton} onPress={onAddMissingCar}>
            <Text style={styles.addButtonText}>Add Missing Car</Text>
          </Pressable>
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.stateTitle}>No suggestions yet</Text>
          <Text style={styles.stateCopy}>
            Start with Add Missing Car when you find something not in the catalog.
          </Text>
        </View>
      }
    />
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 132,
    gap: 12,
  },
  listHeader: {
    marginBottom: 14,
    gap: 8,
  },
  backRow: {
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
  addButton: {
    alignSelf: "flex-start",
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: 21,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  addButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 16,
    gap: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
    marginBottom: 12,
  },
  cardTopRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  cardTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: "700",
  },
  cardMeta: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 18,
  },
  cardNotes: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 19,
  },
  editButton: {
    marginTop: 2,
    alignSelf: "flex-start",
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  editButtonText: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: "700",
  },
  statusBadge: {
    minHeight: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  statusPending: {
    backgroundColor: colors.secondarySoft,
  },
  statusApproved: {
    backgroundColor: "#e4f4ea",
  },
  statusRejected: {
    backgroundColor: "#f8e1db",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "700",
  },
  statusTextPending: {
    color: colors.secondary,
  },
  statusTextApproved: {
    color: colors.success,
  },
  statusTextRejected: {
    color: "#a73c17",
  },
  centerState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyState: {
    paddingTop: 18,
    alignItems: "center",
    gap: 8,
  },
  stateTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
  },
  stateCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
});
