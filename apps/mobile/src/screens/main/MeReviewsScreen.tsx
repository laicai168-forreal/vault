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

import {
  fetchMobileCurrentUserProfile,
  fetchMobilePublicUserReviews,
} from "../../services/userProfile";
import { colors } from "../../theme/colors";
import {
  MobilePublicUserReviewItem,
  MobilePublicUserReviewListResponse,
} from "../../types/user";

type MeReviewsScreenProps = {
  onBack: () => void;
  onOpenPost?: (postId: string) => void;
};

const PAGE_SIZE = 12;

function getInitial(value?: string | null) {
  if (!value?.trim()) return "C";
  return value.trim().charAt(0).toUpperCase();
}

function formatDate(value?: string | null) {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

export function MeReviewsScreen({ onBack, onOpenPost }: MeReviewsScreenProps) {
  const [reviews, setReviews] = useState<MobilePublicUserReviewItem[]>([]);
  const [summary, setSummary] =
    useState<MobilePublicUserReviewListResponse["summary"] | null>(null);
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

    const response = await fetchMobilePublicUserReviews(me.id, {
      limit: PAGE_SIZE,
      offset,
    });

    setReviews((current) =>
      replace ? response.items || [] : [...current, ...(response.items || [])]
    );
    setSummary(response.summary || null);
    setTotal(response.total || 0);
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
          setErrorMessage(error?.message || "Failed to load reviews.");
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
      setErrorMessage(error?.message || "Failed to refresh reviews.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleLoadMore = async () => {
    if (loadingMore || loading || reviews.length >= total) {
      return;
    }

    setLoadingMore(true);
    try {
      await loadPage(reviews.length);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to load more reviews.");
    } finally {
      setLoadingMore(false);
    }
  };

  const renderItem: ListRenderItem<MobilePublicUserReviewItem> = ({ item }) => (
    <View style={styles.reviewCard}>
      <View style={styles.reviewTop}>
        <View style={styles.reviewerWrap}>
          {item.reviewer?.profile_image_url ? (
            <Image source={{ uri: item.reviewer.profile_image_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarFallbackText}>
                {getInitial(item.reviewer?.username)}
              </Text>
            </View>
          )}
          <View style={styles.reviewerCopy}>
            <Text style={styles.reviewerName}>
              {item.reviewer?.username || "Collector"}
            </Text>
            <Text style={styles.reviewDate}>{formatDate(item.created_at)}</Text>
          </View>
        </View>
        <Text style={styles.ratingText}>{`${item.rating}/5`}</Text>
      </View>

      <Text style={styles.reviewComment} numberOfLines={4}>
        {item.comment || "No comment"}
      </Text>

      <Pressable
        style={styles.postLink}
        onPress={() => item.showroom_post?.id && onOpenPost?.(item.showroom_post.id)}
      >
        <Text style={styles.postLinkText} numberOfLines={1}>
          {item.showroom_post?.title || "Marketplace transaction"}
        </Text>
        <Ionicons name="chevron-forward" size={14} color={colors.secondaryDark} />
      </Pressable>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading reviews...</Text>
      </View>
    );
  }

  if (errorMessage && !reviews.length) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load reviews</Text>
        <Text style={styles.centerCopy}>{errorMessage}</Text>
        <Pressable style={styles.retryButton} onPress={() => void handleRefresh()}>
          <Text style={styles.retryButtonText}>Try Again</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <FlatList
      data={reviews}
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
          <Text style={styles.heading}>Reviews</Text>
          <View style={styles.summaryRow}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryValue}>
                {summary?.averageRating ? summary.averageRating.toFixed(1) : "0.0"}
              </Text>
              <Text style={styles.summaryLabel}>Average Rating</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryValue}>{total}</Text>
              <Text style={styles.summaryLabel}>Total Reviews</Text>
            </View>
          </View>
          {!!errorMessage && <Text style={styles.inlineError}>{errorMessage}</Text>}
        </View>
      }
      ListEmptyComponent={
        <View style={styles.emptyState}>
          <Text style={styles.centerTitle}>No reviews yet</Text>
          <Text style={styles.centerCopy}>
            Reviews from sold marketplace transactions will start to show up here.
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
  summaryRow: {
    flexDirection: "row",
    gap: 10,
  },
  summaryCard: {
    flex: 1,
    minHeight: 88,
    borderRadius: 20,
    backgroundColor: colors.surface,
    padding: 14,
    justifyContent: "center",
    gap: 6,
    ...shadowCard,
  },
  summaryValue: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
  },
  summaryLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 18,
  },
  reviewCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 14,
    gap: 10,
    ...shadowCard,
  },
  reviewTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  reviewerWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#ececec",
  },
  avatarFallback: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  avatarFallbackText: {
    color: "#ffffff",
    fontSize: 17,
    fontWeight: "700",
  },
  reviewerCopy: {
    flex: 1,
    gap: 2,
  },
  reviewerName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  reviewDate: {
    color: colors.textMuted,
    fontSize: 12,
  },
  ratingText: {
    color: colors.secondaryDark,
    fontSize: 14,
    fontWeight: "700",
  },
  reviewComment: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  postLink: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: colors.secondarySoft,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  postLinkText: {
    flex: 1,
    color: colors.secondaryDark,
    fontSize: 12,
    fontWeight: "700",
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
