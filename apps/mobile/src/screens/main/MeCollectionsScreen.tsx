import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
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
};

const PAGE_SIZE = 20;

export function MeCollectionsScreen({ onBack }: MeCollectionsScreenProps) {
  const [items, setItems] = useState<MobilePublicUserCollectionSummary[]>([]);
  const [total, setTotal] = useState(0);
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

  const renderItem: ListRenderItem<MobilePublicUserCollectionSummary> = ({ item }) => {
    const imageUrl =
      getMobileCarImageUrl(item.images?.[0]?.s3_url as string | undefined, 500) ||
      undefined;

    return (
      <View style={styles.cardWrap}>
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
      </View>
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
      data={items}
      keyExtractor={(item) => item.carId}
      numColumns={2}
      renderItem={renderItem}
      columnWrapperStyle={styles.row}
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
          {!!errorMessage && <Text style={styles.inlineError}>{errorMessage}</Text>}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.centerTitle}>No collection entries yet</Text>
          <Text style={styles.centerCopy}>
            Cars you own will start to show up here once you add them to your collection.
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
