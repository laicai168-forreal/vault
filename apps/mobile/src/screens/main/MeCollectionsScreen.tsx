import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  ListRenderItem,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { getMobileCarImageUrl } from "../../services/carCatalog";
import {
  fetchMobileCurrentUserProfile,
  fetchMobilePublicUserProfile,
} from "../../services/userProfile";
import { colors } from "../../theme/colors";
import { MobilePublicUserCollectionSummary } from "../../types/user";

type MeCollectionsScreenProps = {
  onBack: () => void;
  onOpenCollection?: (carId: string) => void;
};

const PAGE_SIZE = 20;
type CollectionViewMode = "grid" | "list";
type CollectionFilterMode = "all" | "multiple-owned" | "multiple-entries";

export function MeCollectionsScreen({ onBack, onOpenCollection }: MeCollectionsScreenProps) {
  const [items, setItems] = useState<MobilePublicUserCollectionSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [viewMode, setViewMode] = useState<CollectionViewMode>("grid");
  const [filterMode, setFilterMode] = useState<CollectionFilterMode>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPage = async (offset: number, replace = false) => {
    const me = await fetchMobileCurrentUserProfile();
    if (!me.id) {
      throw new Error("Missing current user id.");
    }

    const response = await fetchMobilePublicUserProfile(me.id, {
      limit: PAGE_SIZE,
      offset,
    });

    setItems((current) =>
      replace ? response.collections.items || [] : [...current, ...(response.collections.items || [])]
    );
    setTotal(response.collections.total || 0);
  };

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        await loadPage(0, true);
      } catch (error: any) {
        if (!cancelled) {
          setErrorMessage(error?.message || "Failed to load your collections.");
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

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorMessage(null);
    try {
      await loadPage(0, true);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to refresh your collections.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleLoadMore = async () => {
    if (loadingMore || loading || items.length >= total) {
      return;
    }

    setLoadingMore(true);
    try {
      await loadPage(items.length);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to load more collections.");
    } finally {
      setLoadingMore(false);
    }
  };

  const visibleItems = useMemo(() => {
    switch (filterMode) {
      case "multiple-owned":
        return items.filter((item) => (item.totalCount || 0) > 1);
      case "multiple-entries":
        return items.filter((item) => (item.batchCount || 0) > 1);
      case "all":
      default:
        return items;
    }
  }, [filterMode, items]);

  const renderGridItem: ListRenderItem<MobilePublicUserCollectionSummary> = ({ item }) => {
    const imageUrl =
      getMobileCarImageUrl(item.images?.[0]?.s3_url as string | undefined, 500) ||
      undefined;

    return (
      <Pressable style={styles.cardWrap} onPress={() => onOpenCollection?.(item.carId)}>
        <View style={styles.card}>
          <View style={styles.imageFrame}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={styles.image} />
            ) : (
              <View style={styles.imageFallback}>
                <Text style={styles.imageFallbackText}>No Image</Text>
              </View>
            )}
          </View>
          <Text style={styles.brand} numberOfLines={1}>
            {item.brand || "Collection"}
          </Text>
          <Text style={styles.title} numberOfLines={2}>
            {item.title || "Untitled car"}
          </Text>
          <Text style={styles.meta}>
            {item.totalCount || 0} owned
          </Text>
        </View>
      </Pressable>
    );
  };

  const renderListItem: ListRenderItem<MobilePublicUserCollectionSummary> = ({ item }) => {
    const imageUrl =
      getMobileCarImageUrl(item.images?.[0]?.s3_url as string | undefined, 500) ||
      undefined;

    return (
      <Pressable style={styles.listRowCard} onPress={() => onOpenCollection?.(item.carId)}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.listRowImage} />
        ) : (
          <View style={styles.listRowImageFallback}>
            <Text style={styles.imageFallbackText}>No Image</Text>
          </View>
        )}
        <View style={styles.listRowCopy}>
          <Text style={styles.brand} numberOfLines={1}>
            {item.brand || "Collection"}
          </Text>
          <Text style={styles.listRowTitle} numberOfLines={2}>
            {item.title || "Untitled car"}
          </Text>
          <Text style={styles.listRowMeta}>
            {item.totalCount || 0} owned · {item.batchCount || 0} entr
            {(item.batchCount || 0) === 1 ? "y" : "ies"}
          </Text>
          {!!item.originalId && (
            <Text style={styles.listRowSubmeta} numberOfLines={1}>
              {item.originalId}
            </Text>
          )}
        </View>
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading your collections...</Text>
      </View>
    );
  }

  if (errorMessage && !items.length) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load collections</Text>
        <Text style={styles.centerCopy}>{errorMessage}</Text>
        <Pressable style={styles.retryButton} onPress={() => void handleRefresh()}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      key={viewMode}
      data={visibleItems}
      keyExtractor={(item) => item.carId}
      numColumns={viewMode === "grid" ? 2 : 1}
      renderItem={viewMode === "grid" ? renderGridItem : renderListItem}
      columnWrapperStyle={viewMode === "grid" ? styles.row : undefined}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      refreshing={refreshing}
      onRefresh={() => void handleRefresh()}
      onEndReachedThreshold={0.35}
      onEndReached={() => void handleLoadMore()}
      ListHeaderComponent={
        <View style={styles.header}>
          <Pressable style={styles.backRow} onPress={onBack}>
            <Ionicons name="chevron-back" size={18} color={colors.text} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
          <Text style={styles.heading}>Collections</Text>
          <Text style={styles.subheading}>
            {total} collection entr{total === 1 ? "y" : "ies"}
          </Text>
          <View style={styles.controlsWrap}>
            <View style={styles.segmentRow}>
              <Pressable
                style={[
                  styles.segmentButton,
                  viewMode === "grid" && styles.segmentButtonActive,
                ]}
                onPress={() => setViewMode("grid")}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    viewMode === "grid" && styles.segmentLabelActive,
                  ]}
                >
                  Grid
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.segmentButton,
                  viewMode === "list" && styles.segmentButtonActive,
                ]}
                onPress={() => setViewMode("list")}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    viewMode === "list" && styles.segmentLabelActive,
                  ]}
                >
                  List
                </Text>
              </Pressable>
            </View>

            <View style={styles.filterRow}>
              {([
                ["all", "All"],
                ["multiple-owned", "2+ Owned"],
                ["multiple-entries", "2+ Entries"],
              ] as Array<[CollectionFilterMode, string]>).map(([value, label]) => (
                <Pressable
                  key={value}
                  style={[
                    styles.filterChip,
                    filterMode === value && styles.filterChipActive,
                  ]}
                  onPress={() => setFilterMode(value)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      filterMode === value && styles.filterChipTextActive,
                    ]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          {!!errorMessage && <Text style={styles.inlineError}>{errorMessage}</Text>}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.centerTitle}>
            {items.length
              ? "No collection entries match this filter"
              : "No collection entries yet"}
          </Text>
          <Text style={styles.centerCopy}>
            {items.length
              ? "Try a different filter or switch back to all collection entries."
              : "Cars you own will start to show up here once you add them to your collection."}
          </Text>
        </View>
      }
      ListFooterComponent={
        loadingMore ? (
          <View style={styles.footerLoader}>
            <ActivityIndicator color={colors.secondary} />
          </View>
        ) : null
      }
    />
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
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 132,
  },
  header: {
    marginBottom: 14,
    gap: 6,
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
  controlsWrap: {
    marginTop: 8,
    gap: 10,
  },
  segmentRow: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 4,
    flexDirection: "row",
    gap: 8,
    ...shadowCard,
  },
  segmentButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentButtonActive: {
    backgroundColor: colors.secondarySoft,
  },
  segmentLabel: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  segmentLabelActive: {
    color: colors.secondaryDark,
  },
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  filterChip: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
    ...shadowCard,
  },
  filterChipActive: {
    backgroundColor: colors.secondarySoft,
  },
  filterChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  filterChipTextActive: {
    color: colors.secondaryDark,
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 18,
  },
  row: {
    gap: 12,
    marginBottom: 12,
    justifyContent: "flex-start",
  },
  cardWrap: {
    width: "48.2%",
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 20,
    padding: 10,
    gap: 8,
    ...shadowCard,
  },
  imageFrame: {
    aspectRatio: 1,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#ececec",
  },
  image: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  imageFallbackText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  brand: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  title: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "700",
    minHeight: 38,
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  listRowCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 10,
    marginBottom: 12,
    ...shadowCard,
  },
  listRowImage: {
    width: 84,
    height: 84,
    borderRadius: 14,
    backgroundColor: "#ececec",
  },
  listRowImageFallback: {
    width: 84,
    height: 84,
    borderRadius: 14,
    backgroundColor: "#ececec",
    alignItems: "center",
    justifyContent: "center",
  },
  listRowCopy: {
    flex: 1,
    gap: 4,
    justifyContent: "center",
  },
  listRowTitle: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "700",
  },
  listRowMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  listRowSubmeta: {
    color: colors.textMuted,
    fontSize: 11,
    lineHeight: 16,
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
  emptyState: {
    paddingTop: 40,
    paddingHorizontal: 28,
    alignItems: "center",
    gap: 10,
  },
  retryButton: {
    minHeight: 42,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  retryButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  footerLoader: {
    paddingVertical: 14,
    alignItems: "center",
  },
});
