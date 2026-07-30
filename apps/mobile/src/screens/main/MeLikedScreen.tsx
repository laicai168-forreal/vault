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
  TextInput,
  View,
} from "react-native";

import { fetchMobileLikedCars, getMobileCarImageUrl } from "../../services/carCatalog";
import { colors } from "../../theme/colors";
import { MobileCar } from "../../types/car";

type MeLikedScreenProps = {
  onBack: () => void;
  onOpenCar?: (carId: string) => void;
};

const PAGE_SIZE = 20;

export function MeLikedScreen({ onBack, onOpenCar }: MeLikedScreenProps) {
  const [items, setItems] = useState<MobileCar[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadLikedCars = async (
    nextPage: number,
    mode: "initial" | "refresh" | "append" = "initial"
  ) => {
    if (mode === "refresh") {
      setRefreshing(true);
    } else if (mode === "append") {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    setErrorMessage(null);

    try {
      const response = await fetchMobileLikedCars({
        page: nextPage,
        pageSize: PAGE_SIZE,
        keyword: searchText.trim() || undefined,
      });

      setPage(response.page || nextPage);
      setTotalPages(response.totalPages || 0);
      setTotalItems(response.totalItems || 0);
      setItems((current) =>
        mode === "append" ? [...current, ...(response.items || [])] : response.items || []
      );
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to load your liked cars.");
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadLikedCars(1, "initial");
    }, 250);

    return () => clearTimeout(timeout);
  }, [searchText]);

  const handleLoadMore = () => {
    if (loading || refreshing || loadingMore || page >= totalPages) {
      return;
    }

    void loadLikedCars(page + 1, "append");
  };

  const renderItem: ListRenderItem<MobileCar> = ({ item }) => {
    const imageUrl =
      getMobileCarImageUrl(item.images?.[0]?.s3_url, 500) ??
      item.images?.[0]?.original_url ??
      undefined;
    const metaLine =
      item.release_date_approximate || item.release_date_ai || item.make || item.make_ai;

    return (
      <Pressable style={styles.rowCard} onPress={() => onOpenCar?.(item.id)}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.rowImage} />
        ) : (
          <View style={styles.rowImageFallback}>
            <Text style={styles.imageFallbackText}>No Image</Text>
          </View>
        )}
        <View style={styles.rowCopy}>
          <Text style={styles.brand} numberOfLines={1}>
            {item.product_line || item.brand || "Liked car"}
          </Text>
          <Text style={styles.title} numberOfLines={2}>
            {item.title || "Untitled car"}
          </Text>
          <Text style={styles.meta} numberOfLines={1}>
            {item.original_id || "No code"}
          </Text>
          <Text style={styles.submeta} numberOfLines={1}>
            {metaLine || "Saved to likes"}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Pressable>
    );
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading your liked cars...</Text>
      </View>
    );
  }

  if (errorMessage && !items.length) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load liked cars</Text>
        <Text style={styles.centerCopy}>{errorMessage}</Text>
        <Pressable style={styles.retryButton} onPress={() => void loadLikedCars(1, "refresh")}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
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
      refreshing={refreshing}
      onRefresh={() => void loadLikedCars(1, "refresh")}
      onEndReachedThreshold={0.35}
      onEndReached={handleLoadMore}
      ListHeaderComponent={
        <View style={styles.header}>
          <Pressable style={styles.backRow} onPress={onBack}>
            <Ionicons name="chevron-back" size={18} color={colors.text} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
          <Text style={styles.heading}>Liked</Text>
          <Text style={styles.subheading}>
            {totalItems} liked car{totalItems === 1 ? "" : "s"}
          </Text>
          <TextInput
            style={styles.searchInput}
            value={searchText}
            onChangeText={setSearchText}
            placeholder="Search liked cars"
            placeholderTextColor={colors.textMuted}
          />
          {!!errorMessage && <Text style={styles.inlineError}>{errorMessage}</Text>}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.centerTitle}>
            {searchText.trim() ? "No liked cars match this search" : "No liked cars yet"}
          </Text>
          <Text style={styles.centerCopy}>
            {searchText.trim()
              ? "Try a different search term."
              : "Cars you heart in the catalog will show up here."}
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
    gap: 8,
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
  searchInput: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 14,
    ...shadowCard,
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 18,
  },
  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 10,
    marginBottom: 12,
    ...shadowCard,
  },
  rowImage: {
    width: 84,
    height: 84,
    borderRadius: 14,
    backgroundColor: "#ececec",
  },
  rowImageFallback: {
    width: 84,
    height: 84,
    borderRadius: 14,
    backgroundColor: "#ececec",
    alignItems: "center",
    justifyContent: "center",
  },
  imageFallbackText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  rowCopy: {
    flex: 1,
    gap: 4,
    justifyContent: "center",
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
  },
  meta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  submeta: {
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
    gap: 10,
  },
  retryButton: {
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: colors.secondary,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  retryButtonText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  footerLoader: {
    paddingVertical: 10,
    alignItems: "center",
  },
});
