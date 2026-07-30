import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { PrimaryButton } from "../../components/PrimaryButton";
import { fetchMobileShowroomPosts } from "../../services/showroom";
import {
  fetchMobileCurrentUserProfile,
  fetchMobileOrderHistory,
  fetchMobilePublicUserProfile,
} from "../../services/userProfile";
import { colors } from "../../theme/colors";
import { getMobileCarImageUrl } from "../../services/carCatalog";
import { MobileShowroomPost } from "../../types/showroom";
import {
  MobileOrderHistoryItem,
  MobilePublicUserProfileResponse,
  MobileUserProfile,
} from "../../types/user";

const COLLECTION_PREVIEW_LIMIT = 4;
const POST_PREVIEW_LIMIT = 4;

type MeHomeScreenProps = {
  onLogout: () => void;
  onOpenCollections?: () => void;
  onOpenLiked?: () => void;
  onOpenFollowers?: () => void;
  onOpenFollowing?: () => void;
  onOpenPosts?: () => void;
  onOpenOrders?: () => void;
  onOpenReviews?: () => void;
  onOpenSettings?: () => void;
};

type QuickStatItem = {
  label: "Collections" | "Followers" | "Following" | "Reviews";
  value: number;
  onPress?: () => void;
};

function formatSince(dateValue?: string | null) {
  if (!dateValue) return "Collector";
  try {
    return `Joined ${new Date(dateValue).getFullYear()}`;
  } catch {
    return "Collector";
  }
}

function formatShortDate(dateValue?: string | null) {
  if (!dateValue) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
    }).format(new Date(dateValue));
  } catch {
    return "";
  }
}

function formatCurrency(amount?: number | null, currency?: string | null) {
  if (amount === undefined || amount === null) {
    return null;
  }

  return `${currency || "USD"} ${amount}`;
}

function getInitial(value?: string | null) {
  if (!value?.trim()) return "M";
  return value.trim().charAt(0).toUpperCase();
}

export function MeHomeScreen({
  onLogout,
  onOpenCollections,
  onOpenLiked,
  onOpenFollowers,
  onOpenFollowing,
  onOpenPosts,
  onOpenOrders,
  onOpenReviews,
  onOpenSettings,
}: MeHomeScreenProps) {
  const [currentUser, setCurrentUser] = useState<MobileUserProfile | null>(null);
  const [profile, setProfile] = useState<MobilePublicUserProfileResponse | null>(null);
  const [posts, setPosts] = useState<MobileShowroomPost[]>([]);
  const [postsTotal, setPostsTotal] = useState(0);
  const [sellingOrders, setSellingOrders] = useState<MobileOrderHistoryItem[]>([]);
  const [sellingTotal, setSellingTotal] = useState(0);
  const [buyingTotal, setBuyingTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        const me = await fetchMobileCurrentUserProfile();
        if (!me.id) {
          throw new Error("Missing current user id.");
        }

        const [nextProfile, nextPosts, nextSelling, nextBuying] = await Promise.all([
          fetchMobilePublicUserProfile(me.id, {
            limit: COLLECTION_PREVIEW_LIMIT,
            offset: 0,
          }),
          fetchMobileShowroomPosts({
            userId: me.id,
            limit: POST_PREVIEW_LIMIT,
            offset: 0,
          }),
          fetchMobileOrderHistory({
            role: "selling",
            limit: 2,
            offset: 0,
          }),
          fetchMobileOrderHistory({
            role: "buying",
            limit: 1,
            offset: 0,
          }),
        ]);

        if (cancelled) return;

        setCurrentUser(me);
        setProfile(nextProfile);
        setPosts(nextPosts.items || []);
        setPostsTotal(nextPosts.total || 0);
        setSellingOrders(nextSelling.items || []);
        setSellingTotal(nextSelling.total || 0);
        setBuyingTotal(nextBuying.total || 0);
      } catch (error: any) {
        if (cancelled) return;
        setErrorMessage(error?.message || "Failed to load your profile.");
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

  const heroUsername = currentUser?.username || profile?.user?.username || "Collector";
  const heroBio =
    currentUser?.bio?.trim() || profile?.user?.bio?.trim() || "Building a diecast collection one car at a time.";
  const avatarUrl = currentUser?.profileImageUrl || profile?.user?.profile_image_url || undefined;
  const reviewSummary = profile?.reviews?.summary;
  const reviewItems = profile?.reviews?.items || [];

  const quickStats = useMemo<QuickStatItem[]>(
    () => [
      {
        label: "Collections",
        value: profile?.stats.collectionsCount || 0,
        onPress: onOpenCollections,
      },
      {
        label: "Followers",
        value: profile?.stats.followersCount || 0,
        onPress: onOpenFollowers,
      },
      {
        label: "Following",
        value: profile?.stats.followingCount || 0,
        onPress: onOpenFollowing,
      },
      {
        label: "Reviews",
        value: reviewSummary?.totalReviews || 0,
        onPress: onOpenReviews,
      },
    ],
    [
      onOpenCollections,
      onOpenFollowers,
      onOpenFollowing,
      onOpenReviews,
      profile?.stats.collectionsCount,
      profile?.stats.followersCount,
      profile?.stats.followingCount,
      reviewSummary?.totalReviews,
    ]
  );

  const hubTiles = [
    {
      key: "collections",
      label: "Collections",
      value: `${profile?.collections.total || 0}`,
      icon: "albums-outline" as const,
      tint: colors.secondarySoft,
      iconColor: "#d49d04",
    },
    {
      key: "posts",
      label: "Posts",
      value: `${postsTotal}`,
      icon: "grid-outline" as const,
      tint: "#ffe7df",
      iconColor: colors.secondary,
    },
    {
      key: "selling",
      label: "Selling",
      value: `${sellingTotal}`,
      icon: "pricetag-outline" as const,
      tint: "#e4f5e9",
      iconColor: colors.success,
    },
    {
      key: "Buying",
      label: "Buying",
      value: `${buyingTotal}`,
      icon: "bag-handle-outline" as const,
      tint: "#e9f0ff",
      iconColor: "#2b6bd8",
    },
    {
      key: "reviews",
      label: "Reviews",
      value: reviewSummary?.averageRating
        ? `${reviewSummary.averageRating.toFixed(1)}★`
        : `${reviewSummary?.totalReviews || 0}`,
      icon: "star-outline" as const,
      tint: "#fff1d9",
      iconColor: "#cf8d16",
    },
    {
      key: "liked",
      label: "Liked",
      value: "Saved",
      icon: "heart-outline" as const,
      tint: "#ffe6ea",
      iconColor: "#d7596b",
    },
    {
      key: "settings",
      label: "Settings",
      value: "Manage",
      icon: "settings-outline" as const,
      tint: "#f0f0f0",
      iconColor: colors.textMuted,
    },
  ];

  const handleSoon = (label: string) => {
    Alert.alert(label, "This page is the next follow-up in the mobile migration.");
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading your collector hub...</Text>
      </View>
    );
  }

  if (errorMessage) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load your profile</Text>
        <Text style={styles.centerCopy}>{errorMessage}</Text>
      </View>
    );
  }

  return (
    <>
      <View style={styles.heroCard}>
        <View style={styles.heroTop}>
          <View style={styles.heroIdentity}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarFallbackText}>{getInitial(heroUsername)}</Text>
              </View>
            )}
            <View style={styles.heroCopyWrap}>
              <Text style={styles.heroName}>{heroUsername}</Text>
              <Text style={styles.heroMeta}>
                {formatSince(profile?.user?.created_at)} · {profile?.stats.collectionsCount || 0} cars
              </Text>
            </View>
          </View>
          <Pressable style={styles.heroIconButton} onPress={onOpenSettings}>
            <Ionicons name="settings-outline" size={20} color={colors.text} />
          </Pressable>
        </View>

        <Text style={styles.heroBio}>{heroBio}</Text>

        <View style={styles.statsRow}>
          {quickStats.map((item) => (
            <Pressable
              key={item.label}
              style={styles.statCell}
              onPress={item.onPress}
              disabled={!item.onPress}
            >
              <Text style={styles.statValue}>{item.value}</Text>
              <Text style={styles.statLabel}>{item.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Hub</Text>
          <Text style={styles.sectionAccent}>Overview</Text>
        </View>
        <View style={styles.hubGrid}>
          {hubTiles.map((tile) => (
            <Pressable
              key={tile.key}
              style={styles.hubTile}
              onPress={() =>
                tile.key === "collections"
                  ? onOpenCollections?.()
                  : tile.key === "liked"
                    ? onOpenLiked?.()
                  : tile.key === "posts"
                    ? onOpenPosts?.()
                    : tile.key === "selling" || tile.key === "Buying"
                      ? onOpenOrders?.()
                      : tile.key === "reviews"
                        ? onOpenReviews?.()
                        : tile.key === "settings"
                          ? onOpenSettings?.()
                          : handleSoon(tile.label)
              }
            >
              <View style={[styles.hubIconWrap, { backgroundColor: tile.tint }]}>
                <Ionicons name={tile.icon} size={22} color={tile.iconColor} />
              </View>
              <Text style={styles.hubTileValue}>{tile.value}</Text>
              <Text style={styles.hubTileLabel}>{tile.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Collections</Text>
          <Pressable onPress={onOpenCollections}>
            <Text style={styles.sectionLink}>View all</Text>
          </Pressable>
        </View>
        <View style={styles.previewGrid}>
          {(profile?.collections.items || []).slice(0, 4).map((item) => {
            const imageUrl =
              getMobileCarImageUrl(item.images?.[0]?.s3_url as string | undefined, 400) ||
              undefined;

            return (
              <View key={item.carId} style={styles.previewCard}>
                <View style={styles.previewImageFrame}>
                  {imageUrl ? (
                    <Image source={{ uri: imageUrl }} style={styles.previewImage} />
                  ) : (
                    <View style={styles.previewFallback}>
                      <Text style={styles.previewFallbackText}>No Image</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.previewBrand}>{item.brand || "Collection"}</Text>
                <Text style={styles.previewTitle} numberOfLines={2}>
                  {item.title || "Untitled car"}
                </Text>
                <Text style={styles.previewMeta}>
                  {item.totalCount || 0} owned
                </Text>
              </View>
            );
          })}
        </View>
        {!profile?.collections.items?.length && (
          <Text style={styles.emptyCopy}>No collection entries yet.</Text>
        )}
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Posts</Text>
          <Pressable onPress={onOpenPosts}>
            <Text style={styles.sectionLink}>View all</Text>
          </Pressable>
        </View>
        <View style={styles.postsList}>
          {posts.slice(0, 3).map((post) => (
            <View key={post.id} style={styles.postRow}>
              <View style={styles.postImageFrame}>
                {post.images?.[0]?.imageUrl ? (
                  <Image source={{ uri: post.images[0].imageUrl }} style={styles.postImage} />
                ) : (
                  <View style={styles.previewFallback}>
                    <Text style={styles.previewFallbackText}>No Image</Text>
                  </View>
                )}
              </View>
              <View style={styles.postCopy}>
                <Text style={styles.postBadge}>
                  {post.post_type === "selling" ? "Selling" : "Display"}
                </Text>
                <Text style={styles.postTitle} numberOfLines={2}>
                  {post.title || "Untitled post"}
                </Text>
                <Text style={styles.postMeta}>
                  {post.like_count || 0} likes · {post.comment_count || 0} comments
                </Text>
              </View>
            </View>
          ))}
        </View>
        {!posts.length && <Text style={styles.emptyCopy}>No showroom posts yet.</Text>}
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Orders</Text>
          <Pressable onPress={onOpenOrders}>
            <Text style={styles.sectionLink}>History</Text>
          </Pressable>
        </View>
        <View style={styles.orderSummaryRow}>
          <View style={styles.orderSummaryCard}>
            <Text style={styles.orderSummaryValue}>{sellingTotal}</Text>
            <Text style={styles.orderSummaryLabel}>Selling</Text>
          </View>
          <View style={styles.orderSummaryCard}>
            <Text style={styles.orderSummaryValue}>{buyingTotal}</Text>
            <Text style={styles.orderSummaryLabel}>Buying</Text>
          </View>
        </View>
        {sellingOrders.slice(0, 2).map((item) => (
          <View key={item.conversationId} style={styles.orderRow}>
            <View style={styles.orderImageFrame}>
              {item.showroomContext.imageUrl ? (
                <Image source={{ uri: item.showroomContext.imageUrl }} style={styles.orderImage} />
              ) : (
                <View style={styles.previewFallback}>
                  <Text style={styles.previewFallbackText}>No Image</Text>
                </View>
              )}
            </View>
            <View style={styles.orderCopy}>
              <Text style={styles.orderTitle} numberOfLines={2}>
                {item.showroomContext.title || "Marketplace listing"}
              </Text>
              <Text style={styles.orderMeta}>
                {item.partner?.username || "Collector"} · {item.showroomContext.transactionStatus || "available"}
              </Text>
            </View>
            <View style={styles.orderAside}>
              {!!formatCurrency(item.showroomContext.price, item.showroomContext.currency) && (
                <Text style={styles.orderPrice}>
                  {formatCurrency(item.showroomContext.price, item.showroomContext.currency)}
                </Text>
              )}
              {!!item.lastMessageAt && (
                <Text style={styles.orderDate}>{formatShortDate(item.lastMessageAt)}</Text>
              )}
            </View>
          </View>
        ))}
        {!sellingOrders.length && <Text style={styles.emptyCopy}>No order history yet.</Text>}
      </View>

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Reviews</Text>
          <Pressable onPress={onOpenReviews}>
            <Text style={styles.sectionLink}>View all</Text>
          </Pressable>
        </View>
        <View style={styles.reviewSummaryBanner}>
          <Text style={styles.reviewSummaryValue}>
            {reviewSummary?.averageRating ? reviewSummary.averageRating.toFixed(1) : "0.0"}
          </Text>
          <View>
            <Text style={styles.reviewSummaryTitle}>Collector rating</Text>
            <Text style={styles.reviewSummaryMeta}>
              {reviewSummary?.totalReviews || 0} review{reviewSummary?.totalReviews === 1 ? "" : "s"}
            </Text>
          </View>
        </View>
        {reviewItems.slice(0, 2).map((review) => (
          <View key={review.id} style={styles.reviewCard}>
            <View style={styles.reviewTop}>
              <Text style={styles.reviewAuthor}>
                {review.reviewer.username || "Collector"}
              </Text>
              <Text style={styles.reviewRating}>{`${review.rating}/5`}</Text>
            </View>
            <Text style={styles.reviewComment} numberOfLines={3}>
              {review.comment || "No comment"}
            </Text>
            <Text style={styles.reviewMeta}>
              {review.showroom_post?.title || "Marketplace transaction"}
            </Text>
          </View>
        ))}
        {!reviewItems.length && <Text style={styles.emptyCopy}>No reviews yet.</Text>}
      </View>

      <View style={styles.logoutCard}>
        <Text style={styles.logoutTitle}>Session</Text>
        <PrimaryButton label="Log Out" theme="outline" onPress={onLogout} />
      </View>
    </>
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
  },
  centerCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 18,
    gap: 14,
    ...shadowCard,
  },
  heroTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  heroIdentity: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.primarySoft,
  },
  avatarFallback: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  avatarFallbackText: {
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "700",
  },
  heroCopyWrap: {
    flex: 1,
    gap: 4,
  },
  heroName: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "700",
  },
  heroMeta: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "500",
  },
  heroIconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  heroBio: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  statsRow: {
    backgroundColor: colors.secondarySoft,
    borderRadius: 18,
    paddingVertical: 14,
    flexDirection: "row",
  },
  statCell: {
    flex: 1,
    alignItems: "center",
    gap: 4,
  },
  statValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "700",
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  sectionCard: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    gap: 14,
    ...shadowCard,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "700",
  },
  sectionAccent: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: "700",
  },
  sectionLink: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: "700",
  },
  hubGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  hubTile: {
    width: "31%",
    minHeight: 108,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    padding: 12,
    justifyContent: "space-between",
  },
  hubIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  hubTileValue: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
  hubTileLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  previewGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  previewCard: {
    width: "48.2%",
    backgroundColor: colors.surfaceMuted,
    borderRadius: 18,
    padding: 10,
    gap: 8,
  },
  previewImageFrame: {
    aspectRatio: 1,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: colors.primarySoft,
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  previewFallback: {
    flex: 1,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  previewFallbackText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  previewBrand: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  previewTitle: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "600",
    minHeight: 38,
  },
  previewMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  emptyCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  postsList: {
    gap: 10,
  },
  postRow: {
    flexDirection: "row",
    gap: 12,
    padding: 10,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
  },
  postImageFrame: {
    width: 82,
    height: 82,
    borderRadius: 14,
    overflow: "hidden",
    backgroundColor: colors.primarySoft,
  },
  postImage: {
    width: "100%",
    height: "100%",
  },
  postCopy: {
    flex: 1,
    gap: 6,
    justifyContent: "center",
  },
  postBadge: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  postTitle: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: "600",
  },
  postMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  orderSummaryRow: {
    flexDirection: "row",
    gap: 10,
  },
  orderSummaryCard: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center",
    gap: 4,
  },
  orderSummaryValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "700",
  },
  orderSummaryLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  orderRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderRadius: 18,
    padding: 10,
  },
  orderImageFrame: {
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: colors.primarySoft,
  },
  orderImage: {
    width: "100%",
    height: "100%",
  },
  orderCopy: {
    flex: 1,
    gap: 4,
  },
  orderTitle: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "600",
  },
  orderMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  orderAside: {
    alignItems: "flex-end",
    gap: 6,
  },
  orderPrice: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: "700",
  },
  orderDate: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "600",
  },
  reviewSummaryBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 18,
    backgroundColor: colors.secondarySoft,
    padding: 14,
  },
  reviewSummaryValue: {
    color: colors.text,
    fontSize: 30,
    fontWeight: "700",
  },
  reviewSummaryTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  reviewSummaryMeta: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  reviewCard: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: 18,
    padding: 12,
    gap: 6,
  },
  reviewTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  reviewAuthor: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  reviewRating: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: "700",
  },
  reviewComment: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  reviewMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  logoutCard: {
    marginTop: 2,
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 16,
    gap: 14,
    ...shadowCard,
  },
  logoutTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
});
