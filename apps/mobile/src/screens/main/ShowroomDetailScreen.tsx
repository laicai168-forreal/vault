import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  createMobileShowroomComment,
  fetchMobileShowroomComments,
  fetchMobileShowroomPost,
  fetchMobileShowroomViewerState,
  likeMobileShowroomPost,
  unlikeMobileShowroomPost,
  updateMobileSellingStatus,
} from "../../services/showroom";
import { SelectionField } from "../../components/SelectionField";
import { fetchMobileCurrentUserProfile } from "../../services/userProfile";
import { colors } from "../../theme/colors";
import {
  MobileShowroomComment,
  MobileShowroomPost,
} from "../../types/showroom";

type ShowroomDetailScreenProps = {
  postId: string;
  onBack: () => void;
  onMessageSeller?: (post: MobileShowroomPost) => void;
  onEditPost?: (postId: string, postType: "selling" | "display_only") => void;
  onOpenProfile?: (userId: string) => void;
  onOpenTag?: (tag: string) => void;
  onOpenCarFilter?: (carId: string, label?: string | null) => void;
};

function formatPrice(post?: MobileShowroomPost | null) {
  const amount = post?.selling_details?.price;
  if (amount === undefined || amount === null) {
    return null;
  }

  return `${post?.selling_details?.currency || "USD"} ${amount}`;
}

function formatDate(value?: string | null) {
  if (!value) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function getInitial(value?: string | null) {
  if (!value?.trim()) return "M";
  return value.trim().charAt(0).toUpperCase();
}

export function ShowroomDetailScreen({
  postId,
  onBack,
  onMessageSeller,
  onEditPost,
  onOpenProfile,
  onOpenTag,
  onOpenCarFilter,
}: ShowroomDetailScreenProps) {
  const [post, setPost] = useState<MobileShowroomPost | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [comments, setComments] = useState<MobileShowroomComment[]>([]);
  const [viewerHasLiked, setViewerHasLiked] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(true);
  const [changingStatus, setChangingStatus] = useState(false);
  const [liking, setLiking] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setErrorMessage(null);

      try {
        const [nextPost, nextComments, viewerState, currentUser] =
          await Promise.all([
            fetchMobileShowroomPost(postId),
            fetchMobileShowroomComments(postId, { limit: 100, offset: 0 }),
            fetchMobileShowroomViewerState(postId).catch(() => ({
              viewerHasLiked: false,
            })),
            fetchMobileCurrentUserProfile().catch(() => null),
          ]);

        if (cancelled) return;
        setPost(nextPost);
        setCurrentUserId(currentUser?.id || null);
        setComments(nextComments.items || []);
        setViewerHasLiked(!!viewerState.viewerHasLiked);
        setSelectedImageIndex(0);
      } catch (error: any) {
        if (cancelled) return;
        setErrorMessage(error?.message || "Failed to load this showroom post.");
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
  }, [postId]);

  const selectedImage = useMemo(
    () =>
      post?.images?.[selectedImageIndex]?.imageUrl ||
      post?.images?.[0]?.imageUrl,
    [post?.images, selectedImageIndex],
  );
  const canMessageSeller =
    post?.post_type === "selling" &&
    !!post.author?.id &&
    post.author.id !== currentUserId;
  const canEditPost = !!post?.author?.id && post.author.id === currentUserId;

  const handleToggleLike = async () => {
    if (!post || liking) return;

    setLiking(true);
    setErrorMessage(null);
    try {
      const response = viewerHasLiked
        ? await unlikeMobileShowroomPost(postId)
        : await likeMobileShowroomPost(postId);
      setViewerHasLiked(response.viewerHasLiked);
      setPost(response.post);
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to update like.");
    } finally {
      setLiking(false);
    }
  };

  const handleCreateComment = async () => {
    const trimmed = commentText.trim();
    if (!trimmed || postingComment || !post) {
      return;
    }

    setPostingComment(true);
    setErrorMessage(null);

    try {
      const comment = await createMobileShowroomComment(postId, trimmed);
      setComments((current) => [...current, comment]);
      setCommentText("");
      setPost((current) =>
        current
          ? {
              ...current,
              comment_count: (current.comment_count || 0) + 1,
            }
          : current,
      );
    } catch (error: any) {
      setErrorMessage(error?.message || "Failed to post comment.");
    } finally {
      setPostingComment(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator color={colors.secondary} />
        <Text style={styles.centerCopy}>Loading post...</Text>
      </View>
    );
  }

  if (errorMessage && !post) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Could not load post</Text>
        <Text style={styles.centerCopy}>{errorMessage}</Text>
      </View>
    );
  }

  if (!post) {
    return (
      <View style={styles.centerState}>
        <Text style={styles.centerTitle}>Post unavailable</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={12}
    >
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {post.post_type === "selling" ? "Marketplace Post" : "Showroom Post"}
        </Text>
      </View>

      {errorMessage ? (
        <Text style={styles.inlineError}>{errorMessage}</Text>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          style={styles.authorRow}
          onPress={() => post.author?.id && onOpenProfile?.(post.author.id)}
        >
          {post.author?.profile_image_url ? (
            <Image
              source={{ uri: post.author.profile_image_url }}
              style={styles.authorAvatar}
            />
          ) : (
            <View style={styles.authorAvatarFallback}>
              <Text style={styles.authorAvatarFallbackText}>
                {getInitial(post.author?.username)}
              </Text>
            </View>
          )}
          <View style={styles.authorCopy}>
            <Text style={styles.authorName}>
              {post.author?.username || "Collector"}
            </Text>
            <Text style={styles.authorMeta}>
              {formatDate(post.published_at || post.created_at)}
            </Text>
          </View>
          <View style={styles.authorRowRight}>
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>
                {post.post_type === "selling" ? "Selling" : "Display"}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={colors.textMuted}
            />
          </View>
        </Pressable>

        {selectedImage ? (
          <View style={styles.galleryWrap}>
            <View style={styles.heroImageFrame}>
              <Image
                source={{ uri: selectedImage }}
                style={styles.heroImage}
                resizeMode="contain"
              />
            </View>
            {(post.images || []).length > 1 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.thumbRow}
              >
                {post.images.map((image, index) => (
                  <Pressable
                    key={`${image.imageUrl}-${index}`}
                    style={[
                      styles.thumbButton,
                      selectedImageIndex === index && styles.thumbButtonActive,
                    ]}
                    onPress={() => setSelectedImageIndex(index)}
                  >
                    <Image
                      source={{ uri: image.imageUrl }}
                      style={styles.thumbImage}
                    />
                  </Pressable>
                ))}
              </ScrollView>
            ) : null}
          </View>
        ) : null}

        <View style={styles.titleBlock}>
          <Text style={styles.postTitle}>{post.title}</Text>
          {!!formatPrice(post) && (
            <Text style={styles.postPrice}>{formatPrice(post)}</Text>
          )}
          <Text style={styles.postDescription}>{post.description}</Text>
          {canMessageSeller ? (
            <Pressable
              style={styles.messageSellerButton}
              onPress={() => onMessageSeller?.(post)}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={17}
                color={colors.text}
              />
              <Text style={styles.messageSellerButtonText}>Message Seller</Text>
            </Pressable>
          ) : null}
          {canEditPost ? (
            <Pressable
              style={styles.editPostButton}
              onPress={() => onEditPost?.(post.id, post.post_type)}
            >
              <Ionicons name="create-outline" size={17} color={colors.text} />
              <Text style={styles.editPostButtonText}>Edit Post</Text>
            </Pressable>
          ) : null}
        </View>

        {canEditPost && post.post_type === "selling" && (
          <View style={{ paddingHorizontal: 16 }}>
            <SelectionField
              label="Listing availability"
              value={
                post.selling_details?.sellingStatus ||
                post.selling_details?.selling_status ||
                "available"
              }
              disabled={
                changingStatus ||
                (post.selling_details?.sellingStatus ||
                  post.selling_details?.selling_status) === "sold"
              }
              options={[
                { value: "available", label: "Available" },
                { value: "pending", label: "Pending" },
                { value: "unavailable", label: "Unavailable" },
                ...((post.selling_details?.sellingStatus ||
                  post.selling_details?.selling_status) === "sold"
                  ? [{ value: "sold", label: "Sold" }]
                  : []),
              ]}
              onChange={async (value) => {
                if (value === "sold" || changingStatus) return;
                setChangingStatus(true);
                setErrorMessage(null);
                try {
                  setPost(
                    await updateMobileSellingStatus(
                      post.id,
                      value as "available" | "pending" | "unavailable",
                    ),
                  );
                } catch (error: any) {
                  setErrorMessage(
                    error.message || "Could not update availability.",
                  );
                } finally {
                  setChangingStatus(false);
                }
              }}
            />
            <Text style={{ color: colors.textMuted, marginBottom: 12 }}>
              Pending items stay visible but cannot be purchased. Unavailable
              items are hidden from Marketplace. Paid orders are marked sold
              automatically.
            </Text>
          </View>
        )}

        {!!post.tags?.length && (
          <View style={styles.tagsWrap}>
            {post.tags.map((tag) => (
              <Pressable
                key={tag}
                style={styles.tagChip}
                onPress={() => onOpenTag?.(tag)}
              >
                <Text style={styles.tagChipText}>#{tag}</Text>
              </Pressable>
            ))}
          </View>
        )}

        {!!post.cars?.length && (
          <View style={styles.linkedCarsBlock}>
            <Text style={styles.sectionTitle}>Linked Cars</Text>
            <View style={styles.linkedCarsWrap}>
              {post.cars.map((car) => (
                <Pressable
                  key={car.id}
                  style={styles.linkedCarChip}
                  onPress={() =>
                    onOpenCarFilter?.(
                      car.id,
                      car.title || car.originalId || car.brand || "Linked car",
                    )
                  }
                >
                  <Text style={styles.linkedCarChipText} numberOfLines={1}>
                    {car.title || car.originalId || "Car"}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <View style={styles.actionRow}>
          <Pressable
            style={[
              styles.actionButton,
              viewerHasLiked && styles.actionButtonActive,
            ]}
            disabled={liking}
            onPress={() => void handleToggleLike()}
          >
            <Ionicons
              name={viewerHasLiked ? "heart" : "heart-outline"}
              size={16}
              color={viewerHasLiked ? colors.secondaryDark : colors.textMuted}
            />
            <Text
              style={[
                styles.actionButtonText,
                viewerHasLiked && styles.actionButtonTextActive,
              ]}
            >
              {post.like_count || 0} Likes
            </Text>
          </Pressable>
          <View style={styles.statPill}>
            <Ionicons
              name="chatbubble-outline"
              size={15}
              color={colors.textMuted}
            />
            <Text style={styles.statPillText}>
              {post.comment_count || 0} Comments
            </Text>
          </View>
        </View>

        <View style={styles.commentsBlock}>
          <Text style={styles.sectionTitle}>Comments</Text>
          <View style={styles.commentComposer}>
            <TextInput
              style={styles.commentInput}
              placeholder="Write a comment"
              placeholderTextColor={colors.textMuted}
              value={commentText}
              onChangeText={setCommentText}
              multiline
            />
            <Pressable
              style={[
                styles.commentSendButton,
                (!commentText.trim() || postingComment) &&
                  styles.commentSendButtonDisabled,
              ]}
              disabled={!commentText.trim() || postingComment}
              onPress={() => void handleCreateComment()}
            >
              <Text style={styles.commentSendButtonText}>
                {postingComment ? "..." : "Post"}
              </Text>
            </Pressable>
          </View>

          <View style={styles.commentsList}>
            {comments.map((comment) => (
              <View key={comment.id} style={styles.commentCard}>
                <View style={styles.commentHeader}>
                  <View style={styles.commentAuthorRow}>
                    {comment.author?.profile_image_url ? (
                      <Image
                        source={{ uri: comment.author.profile_image_url }}
                        style={styles.commentAvatar}
                      />
                    ) : (
                      <View style={styles.commentAvatarFallback}>
                        <Text style={styles.commentAvatarFallbackText}>
                          {getInitial(comment.author?.username)}
                        </Text>
                      </View>
                    )}
                    <View>
                      <Text style={styles.commentAuthor}>
                        {comment.author?.username || "Collector"}
                      </Text>
                      <Text style={styles.commentDate}>
                        {formatDate(comment.created_at)}
                      </Text>
                    </View>
                  </View>
                </View>
                <Text style={styles.commentContent}>{comment.content}</Text>
              </View>
            ))}
            {!comments.length && (
              <Text style={styles.emptyCommentsCopy}>No comments yet.</Text>
            )}
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const shadowCard = {
  shadowColor: "#000000",
  shadowOpacity: 0.04,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    paddingTop: 10,
    gap: 8,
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
  header: {
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  backButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    flex: 1,
  },
  inlineError: {
    color: "#c53030",
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: 16,
  },
  content: {
    paddingHorizontal: 14,
    paddingBottom: 120,
    gap: 12,
  },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  authorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
  },
  authorAvatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  authorAvatarFallbackText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "700",
  },
  authorCopy: {
    flex: 1,
    gap: 2,
  },
  authorRowRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  authorName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
  authorMeta: {
    color: colors.textMuted,
    fontSize: 11,
  },
  typeBadge: {
    minHeight: 24,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: colors.secondarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  typeBadgeText: {
    color: colors.secondaryDark,
    fontSize: 11,
    fontWeight: "700",
  },
  galleryWrap: {
    gap: 8,
  },
  heroImageFrame: {
    height: 320,
    borderRadius: 16,
    backgroundColor: colors.surface,
    overflow: "hidden",
    ...shadowCard,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  thumbRow: {
    gap: 8,
  },
  thumbButton: {
    width: 64,
    height: 64,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "transparent",
  },
  thumbButtonActive: {
    borderColor: colors.secondary,
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  titleBlock: {
    gap: 8,
  },
  postTitle: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "700",
  },
  postPrice: {
    color: colors.secondary,
    fontSize: 22,
    fontWeight: "700",
  },
  postDescription: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
  },
  messageSellerButton: {
    marginTop: 4,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: colors.secondary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    alignSelf: "flex-start",
  },
  messageSellerButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  editPostButton: {
    minHeight: 44,
    borderRadius: 16,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    ...shadowCard,
  },
  editPostButtonText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  tagsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  tagChip: {
    minHeight: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  tagChipText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 28,
  },
  linkedCarsBlock: {
    gap: 8,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  linkedCarsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  linkedCarChip: {
    maxWidth: "100%",
    minHeight: 30,
    paddingHorizontal: 12,
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
  linkedCarChipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "500",
    lineHeight: 30,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionButton: {
    flex: 1,
    minHeight: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    ...shadowCard,
  },
  actionButtonActive: {
    backgroundColor: colors.secondarySoft,
  },
  actionButtonText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  actionButtonTextActive: {
    color: colors.secondaryDark,
  },
  statPill: {
    minHeight: 42,
    paddingHorizontal: 14,
    borderRadius: 21,
    backgroundColor: colors.surface,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    ...shadowCard,
  },
  statPillText: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
  commentsBlock: {
    gap: 10,
  },
  commentComposer: {
    borderRadius: 16,
    backgroundColor: colors.surface,
    padding: 10,
    gap: 8,
    ...shadowCard,
  },
  commentInput: {
    minHeight: 70,
    color: colors.text,
    fontSize: 14,
    textAlignVertical: "top",
  },
  commentSendButton: {
    alignSelf: "flex-end",
    minHeight: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
    backgroundColor: colors.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  commentSendButtonDisabled: {
    opacity: 0.7,
  },
  commentSendButtonText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  commentsList: {
    gap: 10,
  },
  commentCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 12,
    gap: 8,
    ...shadowCard,
  },
  commentHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  commentAuthorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  commentAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primarySoft,
  },
  commentAvatarFallback: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primary,
  },
  commentAvatarFallbackText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  commentAuthor: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  commentDate: {
    color: colors.textMuted,
    fontSize: 11,
  },
  commentContent: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
  emptyCommentsCopy: {
    color: colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
});
