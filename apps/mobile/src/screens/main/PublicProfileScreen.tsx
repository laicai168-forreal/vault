import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { getMobileCarImageUrl } from "../../services/carCatalog";
import { fetchMobileShowroomPosts } from "../../services/showroom";
import {
  fetchMobileCurrentUserProfile,
  fetchMobileFollowStatus,
  fetchMobilePublicUserProfile,
  followMobileUser,
  unfollowMobileUser,
} from "../../services/userProfile";
import { colors } from "../../theme/colors";
import { MobileShowroomPost } from "../../types/showroom";
import { MobileFollowStatus, MobilePublicUserProfileResponse } from "../../types/user";

type PublicProfileScreenProps = {
  userId: string;
  onBack: () => void;
  onOpenPost?: (postId: string) => void;
};

function getInitial(value?: string | null) {
  if (!value?.trim()) return "C";
  return value.trim().charAt(0).toUpperCase();
}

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

function formatPrice(post?: MobileShowroomPost | null) {
  const amount = post?.selling_details?.price;
  if (amount === undefined || amount === null) {
    return null;
  }

  return `${post?.selling_details?.currency || "USD"} ${amount}`;
}

export function PublicProfileScreen({
  userId,
  onBack,
  onOpenPost,
}: PublicProfileScreenProps) {
  const [profile, setProfile] = useState<MobilePublicUserProfileResponse | null>(null);
  const [posts, setPosts] = useState<MobileShowroomPost[]>([]);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [followStatus, setFollowStatus] = useState<MobileFollowStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        const viewer = await fetchMobileCurrentUserProfile();
        if (!viewer?.id) {
          throw new Error("Missing current user id.");
        }

        const [nextProfile, nextPosts, nextFollowStatus] = await Promise.all([
          fetchMobilePublicUserProfile(userId, { limit: 4, offset: 0 }),
          fetchMobileShowroomPosts({ userId, limit: 4, offset: 0 }),
          viewer.id !== userId ? fetchMobileFollowStatus(userId) : Promise.resolve(null),
        ]);

        if (cancelled) return;
        setViewerId(viewer.id);
        setProfile(nextProfile);
        setPosts(nextPosts.items || []);
        setFollowStatus(nextFollowStatus);
      } catch (error: any) {
        if (cancelled) return;
        setErrorMessage(error?.message || "Failed to load this profile.");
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
  }, [userId]);

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading collector profile...</Text>
      </View>
    );
  }

  if (errorMessage || !profile) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load profile</Text>
        <Text style={styles.centerCopy}>{errorMessage || "Profile unavailable."}</Text>
      </View>
    );
  }

  const reviewSummary = profile.reviews?.summary;
  const isOwnProfile = !!viewerId && viewerId === userId;

  const handleToggleFollow = async () => {
    if (isOwnProfile || !followStatus || followLoading) {
      return;
    }

    setFollowLoading(true);

    try {
      const nextStatus = followStatus.following
        ? await unfollowMobileUser(userId)
        : await followMobileUser(userId);

      setFollowStatus(nextStatus);
      setProfile((current) =>
        current
          ? {
              ...current,
              stats: {
                ...current.stats,
                followersCount: Math.max(
                  0,
                  (current.stats.followersCount || 0) + (nextStatus.following ? 1 : -1)
                ),
              },
            }
          : current
      );
    } catch (error: any) {
      Alert.alert(
        followStatus.following ? "Unfollow Failed" : "Follow Failed",
        error?.message || "We could not update this relationship right now."
      );
    } finally {
      setFollowLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <Pressable style={styles.backRow} onPress={onBack}>
        <Ionicons name="chevron-back" size={18} color={colors.text} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      <View style={styles.heroCard}>
        <View style={styles.heroRow}>
          {profile.user?.profile_image_url ? (
            <Image source={{ uri: profile.user.profile_image_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarFallbackText}>{getInitial(profile.user?.username)}</Text>
            </View>
          )}
          <View style={styles.heroCopy}>
            <Text style={styles.heroName}>{profile.user?.username || "Collector"}</Text>
            <Text style={styles.heroMeta}>
              {formatSince(profile.user?.created_at)} · {profile.stats.collectionsCount || 0} cars
            </Text>
            <Text style={styles.heroBio}>
              {profile.user?.bio?.trim() || "Collector profile"}
            </Text>
          </View>
        </View>

        {!isOwnProfile && (
          <View style={styles.heroActionRow}>
            <Pressable
              style={[
                styles.primaryActionButton,
                followStatus?.following && styles.secondaryActionButton,
                followLoading && styles.actionButtonDisabled,
              ]}
              onPress={() => void handleToggleFollow()}
              disabled={followLoading}
            >
              <Text
                style={[
                  styles.primaryActionText,
                  followStatus?.following && styles.secondaryActionText,
                ]}
              >
                {followLoading
                  ? "Updating..."
                  : followStatus?.following
                    ? "Following"
                    : "Follow"}
              </Text>
            </Pressable>
            {!!followStatus?.followedBy && (
              <View style={styles.relationshipBadge}>
                <Text style={styles.relationshipBadgeText}>
                  {followStatus.isFriend ? "Mutual" : "Follows you"}
                </Text>
              </View>
            )}
          </View>
        )}

        <View style={styles.statsRow}>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{profile.stats.collectionsCount || 0}</Text>
            <Text style={styles.statLabel}>Collections</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{profile.stats.followersCount || 0}</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>{profile.stats.followingCount || 0}</Text>
            <Text style={styles.statLabel}>Following</Text>
          </View>
          <View style={styles.statCell}>
            <Text style={styles.statValue}>
              {reviewSummary?.averageRating ? reviewSummary.averageRating.toFixed(1) : "0.0"}
            </Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Posts</Text>
          <Text style={styles.sectionMeta}>{posts.length}</Text>
        </View>
        {!!posts.length ? (
          posts.map((post) => {
            const imageUrl = post.images?.[0]?.imageUrl;
            const price = formatPrice(post);

            return (
              <Pressable key={post.id} style={styles.postCard} onPress={() => onOpenPost?.(post.id)}>
                {imageUrl ? (
                  <Image source={{ uri: imageUrl }} style={styles.postImage} />
                ) : (
                  <View style={styles.postImageFallback}>
                    <Text style={styles.postImageFallbackText}>No Image</Text>
                  </View>
                )}
                <View style={styles.postCopy}>
                  <Text style={styles.postTitle} numberOfLines={2}>
                    {post.title || "Untitled post"}
                  </Text>
                  {!!price && <Text style={styles.postPrice}>{price}</Text>}
                  <Text style={styles.postMeta}>
                    {formatShortDate(post.published_at || post.created_at)} · {post.like_count || 0} likes
                  </Text>
                </View>
              </Pressable>
            );
          })
        ) : (
          <Text style={styles.emptyCopy}>No showroom posts yet.</Text>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Collection Preview</Text>
          <Text style={styles.sectionMeta}>{profile.collections.total || 0}</Text>
        </View>
        {!!profile.collections.items?.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.collectionRow}
          >
            {profile.collections.items.map((item) => {
              const imageUrl =
                getMobileCarImageUrl(item.images?.[0]?.s3_url as string | undefined, 500) ||
                undefined;

              return (
                <View key={item.carId} style={styles.collectionCard}>
                  {imageUrl ? (
                    <Image source={{ uri: imageUrl }} style={styles.collectionImage} />
                  ) : (
                    <View style={styles.collectionImageFallback}>
                      <Text style={styles.postImageFallbackText}>No Image</Text>
                    </View>
                  )}
                  <Text style={styles.collectionTitle} numberOfLines={2}>
                    {item.title || "Untitled car"}
                  </Text>
                  <Text style={styles.collectionMeta}>{item.totalCount || 0} owned</Text>
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <Text style={styles.emptyCopy}>No collection preview yet.</Text>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Reviews</Text>
          <Text style={styles.sectionMeta}>{reviewSummary?.totalReviews || 0}</Text>
        </View>
        {!!profile.reviews?.items?.length ? (
          profile.reviews.items.map((review) => (
            <View key={review.id} style={styles.reviewCard}>
              <View style={styles.reviewTop}>
                <Text style={styles.reviewUser}>{review.reviewer?.username || "Collector"}</Text>
                <Text style={styles.reviewRating}>{review.rating}/5</Text>
              </View>
              <Text style={styles.reviewComment} numberOfLines={3}>
                {review.comment || "No comment"}
              </Text>
              <Text style={styles.reviewMeta}>
                {formatShortDate(review.created_at)} · {review.showroom_post?.title || "Marketplace transaction"}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.emptyCopy}>No reviews yet.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const shadowCard = {
  shadowColor: "#000000",
  shadowOpacity: 0.05,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 5 },
  elevation: 2,
};

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 132,
    gap: 14,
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
    borderRadius: 24,
    padding: 16,
    gap: 14,
    ...shadowCard,
  },
  heroRow: {
    flexDirection: "row",
    gap: 14,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primarySoft,
  },
  avatarFallback: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarFallbackText: {
    color: colors.secondaryDark,
    fontSize: 28,
    fontWeight: "700",
  },
  heroCopy: {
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
    fontSize: 12,
  },
  heroBio: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
  },
  heroActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  primaryActionButton: {
    minHeight: 42,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryActionButton: {
    backgroundColor: colors.surfaceMuted,
  },
  actionButtonDisabled: {
    opacity: 0.65,
  },
  primaryActionText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryActionText: {
    color: colors.text,
  },
  relationshipBadge: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 999,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  relationshipBadgeText: {
    color: colors.secondaryDark,
    fontSize: 12,
    fontWeight: "700",
  },
  statsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    paddingTop: 12,
  },
  statCell: {
    width: "25%",
    alignItems: "center",
    gap: 2,
  },
  statValue: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 11,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  sectionMeta: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  postCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 10,
    ...shadowCard,
  },
  postImage: {
    width: 84,
    height: 84,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
  },
  postImageFallback: {
    width: 84,
    height: 84,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  postImageFallbackText: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
  },
  postCopy: {
    flex: 1,
    gap: 4,
    justifyContent: "center",
  },
  postTitle: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: "600",
  },
  postPrice: {
    color: colors.secondary,
    fontSize: 15,
    fontWeight: "700",
  },
  postMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  collectionRow: {
    gap: 10,
    paddingRight: 12,
  },
  collectionCard: {
    width: 138,
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 10,
    gap: 8,
    ...shadowCard,
  },
  collectionImage: {
    width: "100%",
    height: 96,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
  },
  collectionImageFallback: {
    width: "100%",
    height: 96,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  collectionTitle: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "600",
  },
  collectionMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  reviewCard: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 12,
    gap: 6,
    ...shadowCard,
  },
  reviewTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  reviewUser: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  reviewRating: {
    color: colors.secondaryDark,
    fontSize: 13,
    fontWeight: "700",
  },
  reviewComment: {
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
  },
  reviewMeta: {
    color: colors.textMuted,
    fontSize: 12,
  },
  emptyCopy: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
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
  },
  centerCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
});
