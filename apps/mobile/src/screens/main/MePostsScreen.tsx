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

import { fetchMobileShowroomPosts } from "../../services/showroom";
import { fetchMobileCurrentUserProfile } from "../../services/userProfile";
import { colors } from "../../theme/colors";
import { MobileShowroomPost } from "../../types/showroom";

type MePostsScreenProps = {
  onBack: () => void;
  onCreate?: () => void;
  onOpenPost?: (postId: string) => void;
};

type PostFilter = "all" | "display_only" | "selling";

const PAGE_SIZE = 20;

export function MePostsScreen({
  onBack,
  onOpenPost,
  onCreate,
}: MePostsScreenProps) {
  const [items, setItems] = useState<MobileShowroomPost[]>([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState<PostFilter>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadPage = async (
    offset: number,
    replace = false,
    nextFilter: PostFilter = filter,
  ) => {
    const me = await fetchMobileCurrentUserProfile();
    if (!me.id) {
      throw new Error("Missing current user id.");
    }

    const response = await fetchMobileShowroomPosts({
      userId: me.id,
      limit: PAGE_SIZE,
      offset,
      postType: nextFilter === "all" ? undefined : nextFilter,
    });

    setItems((current) =>
      replace ? response.items || [] : [...current, ...(response.items || [])],
    );
    setTotal(response.total || 0);
  };

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        await loadPage(0, true, filter);
      } catch (error: any) {
        if (!cancelled) {
          setErrorMessage(error?.message || "Failed to load your posts.");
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
  }, [filter]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setErrorMessage(null);
    try {
      await loadPage(0, true, filter);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to refresh your posts.");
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
      await loadPage(items.length, false, filter);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to load more posts.");
    } finally {
      setLoadingMore(false);
    }
  };

  const renderItem: ListRenderItem<MobileShowroomPost> = ({ item }) => (
    <Pressable style={styles.card} onPress={() => onOpenPost?.(item.id)}>
      <View style={styles.imageFrame}>
        {item.images?.[0]?.imageUrl ? (
          <Image
            source={{ uri: item.images[0].imageUrl }}
            style={styles.image}
          />
        ) : (
          <View style={styles.imageFallback}>
            <Text style={styles.imageFallbackText}>No Image</Text>
          </View>
        )}
        <View style={styles.typeBadge}>
          <Text style={styles.typeBadgeText}>
            {item.post_type === "selling" ? "Selling" : "Display"}
          </Text>
        </View>
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title || "Untitled post"}
        </Text>
        <Text style={styles.description} numberOfLines={2}>
          {item.description || "No description"}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>{item.like_count || 0} likes</Text>
          <Text style={styles.metaText}>
            {item.comment_count || 0} comments
          </Text>
        </View>
      </View>
    </Pressable>
  );

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading your posts...</Text>
      </View>
    );
  }

  if (errorMessage && !items.length) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load posts</Text>
        <Text style={styles.centerCopy}>{errorMessage}</Text>
        <Pressable
          style={styles.retryButton}
          onPress={() => void handleRefresh()}
        >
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
      onRefresh={() => void handleRefresh()}
      onEndReachedThreshold={0.35}
      onEndReached={() => void handleLoadMore()}
      ListHeaderComponent={
        <View style={styles.header}>
          <Pressable style={styles.backRow} onPress={onBack}>
            <Ionicons name="chevron-back" size={18} color={colors.text} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text style={styles.heading}>Posts</Text>
            {onCreate && (
              <Pressable
                onPress={onCreate}
                style={{
                  backgroundColor: colors.primary,
                  padding: 12,
                  borderRadius: 24,
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "700" }}>
                  + Sell an item
                </Text>
              </Pressable>
            )}
          </View>
          <Text style={styles.subheading}>
            {total} post{total === 1 ? "" : "s"}
          </Text>
          <View style={styles.filterRow}>
            {[
              { key: "all", label: "All" },
              { key: "display_only", label: "Display" },
              { key: "selling", label: "Selling" },
            ].map((item) => {
              const active = filter === item.key;
              return (
                <Pressable
                  key={item.key}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setFilter(item.key as PostFilter)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      active && styles.filterChipTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {!!errorMessage && (
            <Text style={styles.inlineError}>{errorMessage}</Text>
          )}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.centerTitle}>No posts yet</Text>
          <Text style={styles.centerCopy}>
            Posts you publish in Showroom or Marketplace will show up here.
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
    gap: 12,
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
  filterRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  filterChip: {
    minHeight: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  filterChipActive: {
    backgroundColor: colors.secondarySoft,
  },
  filterChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  filterChipTextActive: {
    color: colors.secondaryDark,
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 18,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    overflow: "hidden",
    ...shadowCard,
  },
  imageFrame: {
    aspectRatio: 1.2,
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
  typeBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    minHeight: 24,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  typeBadgeText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "700",
  },
  cardBody: {
    padding: 14,
    gap: 8,
  },
  title: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: "700",
  },
  description: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: "row",
    gap: 12,
  },
  metaText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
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
