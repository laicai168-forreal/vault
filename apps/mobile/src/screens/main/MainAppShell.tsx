import { Ionicons } from "@expo/vector-icons";
import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  addCarToCollection,
  dislikeCar,
  likeCar,
  removeCarFromCollection,
} from "../../services/collectionActions";
import {
  createMobileMessageSocketTicket,
  fetchMobileConversations,
} from "../../services/messages";
import * as Notifications from "expo-notifications";
import { pushDestination, registerMobilePush, setActivePushConversation } from "../../services/pushNotifications";
import { SessionExpiredError } from "../../services/sessionManager";
import { colors } from "../../theme/colors";
import { BrandsScreen } from "./BrandsScreen";
import { CarDetailScreen } from "./CarDetailScreen";
import { CarSuggestionCreateScreen } from "./CarSuggestionCreateScreen";
import { CarSuggestionsScreen } from "./CarSuggestionsScreen";
import { CarsScreen } from "./CarsScreen";
import { MessagesInboxScreen } from "./MessagesInboxScreen";
import { MessageThreadScreen } from "./MessageThreadScreen";
import { MeHomeScreen } from "./MeHomeScreen";
import { MeCollectionsScreen } from "./MeCollectionsScreen";
import { MeCollectionManageScreen } from "./MeCollectionManageScreen";
import { MeLikedScreen } from "./MeLikedScreen";
import { MeConnectionsScreen } from "./MeConnectionsScreen";
import { MePostsScreen } from "./MePostsScreen";
import { MeOrderHistoryScreen } from "./MeOrderHistoryScreen";
import { MeReviewsScreen } from "./MeReviewsScreen";
import { MeSettingsScreen } from "./MeSettingsScreen";
import {
  MobileDirectConversationListItem,
  MobileMessageRealtimeEvent,
} from "../../types/user";
import { ShowroomScreen } from "./ShowroomScreen";
import { AddPostScreen } from "./AddPostScreen";
import { SellPostScreen } from "./SellPostScreen";
import { ShowroomDetailScreen } from "./ShowroomDetailScreen";
import { PublicProfileScreen } from "./PublicProfileScreen";

export type MainTabKey = "cars" | "showroom" | "add-post" | "messages" | "me";
type ShowroomMode = "showroom" | "marketplace";

type MainAppShellProps = {
  activeTab: MainTabKey;
  onChangeTab: (tab: MainTabKey) => void;
  onLogout: () => void;
};

type CarStateOverride = {
  own?: boolean;
  liked?: boolean;
  loadingOwn?: boolean;
  loadingLiked?: boolean;
};

const mainTabs: Array<{
  key: MainTabKey;
  label: string;
  icon: (active: boolean, unreadCount?: number) => ReactNode;
}> = [
  {
    key: "cars",
    label: "Cars",
    icon: (active) => (
      <Ionicons
        name={active ? "car-sport" : "car-sport-outline"}
        size={22}
        color={active ? colors.secondary : colors.textMuted}
      />
    ),
  },
  {
    key: "showroom",
    label: "Showroom",
    icon: (active) => (
      <Ionicons
        name={active ? "grid" : "grid-outline"}
        size={22}
        color={active ? colors.secondary : colors.textMuted}
      />
    ),
  },
  {
    key: "add-post",
    label: "Sell",
    icon: () => (
      <View style={styles.centerTabIcon}>
        <Ionicons name="add" size={28} color={colors.primary} />
      </View>
    ),
  },
  {
    key: "messages",
    label: "Messages",
    icon: (active, unreadCount) => (
      <View style={styles.tabIconWrap}>
        <Ionicons
          name={active ? "chatbubble" : "chatbubble-outline"}
          size={22}
          color={active ? colors.secondary : colors.textMuted}
        />
        {!!unreadCount && (
          <View style={styles.tabUnreadBadge}>
            <Text style={styles.tabUnreadBadgeText}>
              {unreadCount > 99 ? "99+" : unreadCount}
            </Text>
          </View>
        )}
      </View>
    ),
  },
  {
    key: "me",
    label: "Me",
    icon: (active) => (
      <Ionicons
        name={active ? "person-circle" : "person-circle-outline"}
        size={22}
        color={active ? colors.secondary : colors.textMuted}
      />
    ),
  },
];

export function MainAppShell({
  activeTab,
  onChangeTab,
  onLogout,
}: MainAppShellProps) {
  const [showroomMode, setShowroomMode] = useState<ShowroomMode>("showroom");
  const [showroomTagKey, setShowroomTagKey] = useState("");
  const [showroomCarFilter, setShowroomCarFilter] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [carsView, setCarsView] = useState<
    | "list"
    | "brands"
    | "detail"
    | "suggestions"
    | "create-suggestion"
    | "correct-suggestion"
    | "edit-suggestion"
  >("list");
  const [selectedCarId, setSelectedCarId] = useState<string | null>(null);
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [selectedSuggestionId, setSelectedSuggestionId] = useState<
    string | null
  >(null);
  const [messagesView, setMessagesView] = useState<"inbox" | "thread">("inbox");
  const [selectedConversationItem, setSelectedConversationItem] =
    useState<MobileDirectConversationListItem | null>(null);
  const [messagesUnreadCount, setMessagesUnreadCount] = useState(0);
  const [messagesRealtimeEvent, setMessagesRealtimeEvent] =
    useState<MobileMessageRealtimeEvent | null>(null);
  const [showroomView, setShowroomView] = useState<
    "feed" | "detail" | "profile"
  >("feed");
  const [selectedShowroomPostId, setSelectedShowroomPostId] = useState<
    string | null
  >(null);
  const [selectedShowroomProfileUserId, setSelectedShowroomProfileUserId] =
    useState<string | null>(null);
  const [composerKind, setComposerKind] = useState<"selling" | "display_only">(
    "selling",
  );
  const [editingShowroomPostId, setEditingShowroomPostId] = useState<
    string | null
  >(null);
  const [meView, setMeView] = useState<
    | "home"
    | "collections"
    | "collection-manage"
    | "liked"
    | "followers"
    | "following"
    | "connections-profile"
    | "posts"
    | "post-detail"
    | "orders"
    | "order-thread"
    | "reviews"
    | "review-post-detail"
    | "settings"
  >("home");
  const [selectedMeProfileUserId, setSelectedMeProfileUserId] = useState<
    string | null
  >(null);
  const [selectedCollectionCarId, setSelectedCollectionCarId] = useState<
    string | null
  >(null);
  const [meConnectionsSource, setMeConnectionsSource] = useState<
    "followers" | "following"
  >("followers");
  const [carStateOverrides, setCarStateOverrides] = useState<
    Record<string, CarStateOverride>
  >({});

  const lastPush = useRef<string | null>(null);
  useEffect(() => {
    let mounted = true;
    const openPush = async (response: Notifications.NotificationResponse) => {
      const target = pushDestination(response.notification.request.content.data);
      if (!target || lastPush.current === target.notificationId) return;
      try {
        const inbox = await fetchMobileConversations();
        if (!mounted) return;
        const item = inbox.items.find(row => row.conversationId === target.conversationId);
        // Resolve against the signed-in user's inbox, never trust a notification as authorization.
        if (!item) return;
        lastPush.current = target.notificationId;
        setSelectedConversationItem(item);
        setMessagesView("thread");
        onChangeTab("messages");
        await Notifications.clearLastNotificationResponseAsync();
      } catch { /* Keep the notification available to retry after a network failure. */ }
    };
    void registerMobilePush().catch(() => {});
    void Notifications.getLastNotificationResponseAsync().then(response => {
      if (response && mounted) void openPush(response);
    });
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => void openPush(response));
    const tokenListener = Notifications.addPushTokenListener(() => { void registerMobilePush(false).catch(() => {}); });
    const foreground = AppState.addEventListener("change", state => {
      if (state === "active") void registerMobilePush(false).catch(() => {});
    });
    return () => { mounted = false; responseListener.remove(); tokenListener.remove(); foreground.remove(); };
  }, [onChangeTab]);

  useEffect(() => {
    const viewingThread = (activeTab === "messages" && messagesView === "thread") || (activeTab === "me" && meView === "order-thread");
    setActivePushConversation(viewingThread ? selectedConversationItem?.conversationId || null : null);
    return () => setActivePushConversation(null);
  }, [activeTab, messagesView, meView, selectedConversationItem?.conversationId]);

  useEffect(() => {
    void Notifications.setBadgeCountAsync(messagesUnreadCount).catch(() => {});
  }, [messagesUnreadCount]);

  const refreshMessagesUnreadCount = useCallback(async () => {
    try {
      const response = await fetchMobileConversations();
      setMessagesUnreadCount(response.totalUnreadCount || 0);
    } catch {
      // Keep existing badge state on background refresh failures.
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const openSocket = async () => {
      try {
        const ticket = await createMobileMessageSocketTicket();
        if (cancelled) return;

        socket = new WebSocket(
          `${ticket.websocketUrl}?ticket=${encodeURIComponent(ticket.ticket)}`,
        );

        socket.onmessage = (event) => {
          try {
            const parsed = JSON.parse(String(event.data || "{}"));
            if (!cancelled) {
              setMessagesRealtimeEvent({
                ...parsed,
                receivedAt: Date.now(),
              });
            }
            void refreshMessagesUnreadCount();
          } catch {
            // Ignore malformed realtime payloads.
          }
        };

        socket.onclose = () => {
          if (cancelled) return;
          reconnectTimer = setTimeout(() => {
            void openSocket();
          }, 2000);
        };

        socket.onerror = () => {
          try {
            socket?.close();
          } catch {
            // no-op
          }
        };
      } catch (error) {
        if (cancelled) return;
        if (error instanceof SessionExpiredError) return;
        reconnectTimer = setTimeout(() => {
          void openSocket();
        }, 5000);
      }
    };

    void refreshMessagesUnreadCount();
    void openSocket();

    return () => {
      cancelled = true;
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }
      try {
        socket?.close();
      } catch {
        // no-op
      }
    };
  }, [refreshMessagesUnreadCount]);

  const updateCarOverride = (
    carId: string,
    patch: Partial<CarStateOverride>,
  ) => {
    setCarStateOverrides((current) => ({
      ...current,
      [carId]: {
        ...(current[carId] || {}),
        ...patch,
      },
    }));
  };

  const handleToggleOwn = async (carId: string, currentOwn: boolean) => {
    updateCarOverride(carId, { own: !currentOwn, loadingOwn: true });

    try {
      if (currentOwn) {
        await removeCarFromCollection(carId);
      } else {
        await addCarToCollection(carId);
      }

      updateCarOverride(carId, { own: !currentOwn, loadingOwn: false });
    } catch (error: any) {
      updateCarOverride(carId, { own: currentOwn, loadingOwn: false });
      Alert.alert(
        "Collection Update Failed",
        error?.message || "We could not update your collection right now.",
      );
    }
  };

  const handleToggleLiked = async (carId: string, currentLiked: boolean) => {
    updateCarOverride(carId, { liked: !currentLiked, loadingLiked: true });

    try {
      if (currentLiked) {
        await dislikeCar(carId);
      } else {
        await likeCar(carId);
      }

      updateCarOverride(carId, { liked: !currentLiked, loadingLiked: false });
    } catch (error: any) {
      updateCarOverride(carId, { liked: currentLiked, loadingLiked: false });
      Alert.alert(
        "Like Update Failed",
        error?.message || "We could not update your like right now.",
      );
    }
  };

  const renderCarsScreen = () => {
    if (carsView === "detail" && selectedCarId) {
      return (
        <CarDetailScreen
          carId={selectedCarId}
          onCorrectInfo={(carId) => {
            setSelectedCarId(carId);
            setCarsView("correct-suggestion");
          }}
          stateOverride={
            selectedCarId ? carStateOverrides[selectedCarId] : undefined
          }
          onToggleOwn={handleToggleOwn}
          onToggleLiked={handleToggleLiked}
          onBack={() => {
            setSelectedCarId(null);
            setCarsView("list");
          }}
        />
      );
    }

    if (carsView === "brands") {
      return (
        <BrandsScreen
          onBack={() => setCarsView("list")}
          onSelectBrand={(brandId) => {
            setSelectedBrandId(brandId);
            setCarsView("list");
          }}
        />
      );
    }

    if (carsView === "suggestions") {
      return (
        <CarSuggestionsScreen
          onBack={() => setCarsView("list")}
          onAddMissingCar={() => setCarsView("create-suggestion")}
          onEditSuggestion={(requestId) => {
            setSelectedSuggestionId(requestId);
            setCarsView("edit-suggestion");
          }}
        />
      );
    }

    if (carsView === "create-suggestion") {
      return (
        <CarSuggestionCreateScreen
          onBack={() => setCarsView("list")}
          onSubmitted={() => setCarsView("suggestions")}
        />
      );
    }

    if (carsView === "correct-suggestion" && selectedCarId) {
      return (
        <CarSuggestionCreateScreen
          mode="correction"
          carId={selectedCarId}
          onBack={() => setCarsView("detail")}
          onSubmitted={() => setCarsView("suggestions")}
        />
      );
    }

    if (carsView === "edit-suggestion" && selectedSuggestionId) {
      return (
        <CarSuggestionCreateScreen
          requestId={selectedSuggestionId}
          onBack={() => setCarsView("suggestions")}
          onSubmitted={() => setCarsView("suggestions")}
        />
      );
    }

    return (
      <CarsScreen
        onOpenCar={(carId) => {
          setSelectedCarId(carId);
          setCarsView("detail");
        }}
        onOpenBrands={() => setCarsView("brands")}
        onOpenAddMissingCar={() => setCarsView("create-suggestion")}
        onOpenMySuggestions={() => setCarsView("suggestions")}
        selectedBrandId={selectedBrandId}
        onChangeSelectedBrandId={setSelectedBrandId}
        carStateOverrides={carStateOverrides}
        onToggleOwn={handleToggleOwn}
        onToggleLiked={handleToggleLiked}
      />
    );
  };

  const renderShowroomScreen = () => {
    if (showroomView === "profile" && selectedShowroomProfileUserId) {
      return (
        <PublicProfileScreen
          userId={selectedShowroomProfileUserId}
          onBack={() => {
            setSelectedShowroomProfileUserId(null);
            setShowroomView("feed");
          }}
          onOpenPost={(postId) => {
            setSelectedShowroomPostId(postId);
            setShowroomView("detail");
          }}
        />
      );
    }

    if (showroomView === "detail" && selectedShowroomPostId) {
      return (
        <ShowroomDetailScreen
          postId={selectedShowroomPostId}
          onEditPost={(postId, postType) => {
            setComposerKind(postType);
            setEditingShowroomPostId(postId);
            onChangeTab("add-post");
          }}
          onOpenProfile={(userId) => {
            setSelectedShowroomPostId(null);
            setSelectedShowroomProfileUserId(userId);
            setShowroomView("profile");
          }}
          onOpenTag={(tag) => {
            setShowroomMode("showroom");
            setShowroomTagKey(tag.replace(/^#/, ""));
            setShowroomCarFilter(null);
            setSelectedShowroomPostId(null);
            setShowroomView("feed");
          }}
          onOpenCarFilter={(carId, label) => {
            setShowroomMode("showroom");
            setShowroomTagKey("");
            setShowroomCarFilter({
              id: carId,
              label: label || "Linked car",
            });
            setSelectedShowroomPostId(null);
            setShowroomView("feed");
          }}
          onMessageSeller={(post) => {
            if (!post.author?.id) {
              return;
            }

            setSelectedConversationItem({
              conversationId: `showroom:${post.id}:${post.author.id}`,
              partnerUserId: post.author.id,
              conversationType: "showroom_transaction",
              partner: {
                id: post.author.id,
                username: post.author.username ?? null,
                profileImageUrl: post.author.profile_image_url ?? null,
                bio: null,
              },
              lastMessageAt: null,
              lastMessagePreview: null,
              lastMessageSenderId: null,
              pendingRequest: false,
              unreadCount: 0,
              mode: "transaction",
              isFriend: false,
              blocking: false,
              blockedBy: false,
              canSendMedia: false,
              showroomContext: {
                postId: post.id,
                title: post.title,
                imageUrl: post.images?.[0]?.imageUrl || null,
                price: post.selling_details?.price ?? null,
                currency: post.selling_details?.currency ?? null,
                transactionStatus:
                  post.selling_details?.selling_status ||
                  post.selling_details?.sellingStatus ||
                  "available",
                sellerUserId: post.author.id,
                buyerUserId: null,
              },
            });
            setMessagesView("thread");
            onChangeTab("messages");
          }}
          onBack={() => {
            setSelectedShowroomPostId(null);
            setShowroomView("feed");
          }}
        />
      );
    }

    return (
      <ShowroomScreen
        onCreate={() => {
          setComposerKind(
            showroomMode === "marketplace" ? "selling" : "display_only",
          );
          setEditingShowroomPostId(null);
          onChangeTab("add-post");
        }}
        mode={showroomMode}
        onChangeMode={setShowroomMode}
        tagKey={showroomTagKey}
        carFilter={showroomCarFilter}
        onChangeTagKey={setShowroomTagKey}
        onChangeCarFilter={setShowroomCarFilter}
        onOpenProfile={(userId) => {
          setSelectedShowroomProfileUserId(userId);
          setShowroomView("profile");
        }}
        onOpenPost={(postId) => {
          setSelectedShowroomPostId(postId);
          setShowroomView("detail");
        }}
      />
    );
  };

  const renderAddPostScreen = () => {
    const Composer =
      composerKind === "selling" ? SellPostScreen : AddPostScreen;
    return (
      <Composer
        postId={editingShowroomPostId}
        onBack={
          editingShowroomPostId
            ? () => {
                setEditingShowroomPostId(null);
                onChangeTab("showroom");
              }
            : undefined
        }
        onSubmitted={(post) => {
          setSelectedShowroomPostId(post.id);
          setEditingShowroomPostId(null);
          setShowroomView("detail");
          onChangeTab("showroom");
        }}
      />
    );
  };

  const renderMessagesScreen = () => {
    if (messagesView === "thread" && selectedConversationItem) {
      return (
        <MessageThreadScreen
          conversationItem={selectedConversationItem}
          realtimeEvent={messagesRealtimeEvent}
          onUnreadCleared={(clearedCount) => {
            setMessagesUnreadCount((current) =>
              Math.max(0, current - clearedCount),
            );
            setSelectedConversationItem((current) =>
              current
                ? {
                    ...current,
                    unreadCount: 0,
                  }
                : current,
            );
          }}
          onBack={() => {
            setSelectedConversationItem(null);
            setMessagesView("inbox");
          }}
        />
      );
    }

    return (
      <MessagesInboxScreen
        realtimeEvent={messagesRealtimeEvent}
        onUnreadCountChange={setMessagesUnreadCount}
        onOpenConversation={(item) => {
          setSelectedConversationItem(item);
          setMessagesView("thread");
        }}
      />
    );
  };

  const renderMeScreen = () =>
    meView === "collections" ? (
      <MeCollectionsScreen
        onBack={() => setMeView("home")}
        onOpenCollection={(carId) => {
          setSelectedCollectionCarId(carId);
          setMeView("collection-manage");
        }}
      />
    ) : meView === "collection-manage" && selectedCollectionCarId ? (
      <MeCollectionManageScreen
        carId={selectedCollectionCarId}
        onBack={() => {
          setSelectedCollectionCarId(null);
          setMeView("collections");
        }}
      />
    ) : meView === "liked" ? (
      <MeLikedScreen
        onBack={() => setMeView("home")}
        onOpenCar={(carId) => {
          setSelectedCarId(carId);
          onChangeTab("cars");
          setCarsView("detail");
        }}
      />
    ) : meView === "followers" ? (
      <MeConnectionsScreen
        mode="followers"
        onBack={() => setMeView("home")}
        onOpenProfile={(userId) => {
          setMeConnectionsSource("followers");
          setSelectedMeProfileUserId(userId);
          setMeView("connections-profile");
        }}
      />
    ) : meView === "following" ? (
      <MeConnectionsScreen
        mode="following"
        onBack={() => setMeView("home")}
        onOpenProfile={(userId) => {
          setMeConnectionsSource("following");
          setSelectedMeProfileUserId(userId);
          setMeView("connections-profile");
        }}
      />
    ) : meView === "connections-profile" && selectedMeProfileUserId ? (
      <PublicProfileScreen
        userId={selectedMeProfileUserId}
        onBack={() => {
          setSelectedMeProfileUserId(null);
          setMeView(meConnectionsSource);
        }}
        onOpenPost={(postId) => {
          setSelectedShowroomPostId(postId);
          setMeView("post-detail");
        }}
      />
    ) : meView === "posts" ? (
      <MePostsScreen
        onCreate={() => {
          setComposerKind("selling");
          setEditingShowroomPostId(null);
          onChangeTab("add-post");
        }}
        onBack={() => setMeView("home")}
        onOpenPost={(postId) => {
          setSelectedShowroomPostId(postId);
          setMeView("post-detail");
        }}
      />
    ) : meView === "post-detail" && selectedShowroomPostId ? (
      <ShowroomDetailScreen
        postId={selectedShowroomPostId}
        onEditPost={(postId, postType) => {
          setComposerKind(postType);
          setEditingShowroomPostId(postId);
          onChangeTab("add-post");
        }}
        onBack={() => {
          setSelectedShowroomPostId(null);
          setMeView("posts");
        }}
      />
    ) : meView === "orders" ? (
      <MeOrderHistoryScreen
        onBack={() => setMeView("home")}
        onOpenConversation={(item) => {
          setSelectedConversationItem(item);
          setMeView("order-thread");
        }}
      />
    ) : meView === "order-thread" && selectedConversationItem ? (
      <MessageThreadScreen
        conversationItem={selectedConversationItem}
        realtimeEvent={messagesRealtimeEvent}
        onUnreadCleared={(clearedCount) => {
          setMessagesUnreadCount((current) =>
            Math.max(0, current - clearedCount),
          );
          setSelectedConversationItem((current) =>
            current
              ? {
                  ...current,
                  unreadCount: 0,
                }
              : current,
          );
        }}
        onBack={() => {
          setSelectedConversationItem(null);
          setMeView("orders");
        }}
      />
    ) : meView === "reviews" ? (
      <MeReviewsScreen
        onBack={() => setMeView("home")}
        onOpenPost={(postId) => {
          setSelectedShowroomPostId(postId);
          setMeView("review-post-detail");
        }}
      />
    ) : meView === "review-post-detail" && selectedShowroomPostId ? (
      <ShowroomDetailScreen
        postId={selectedShowroomPostId}
        onEditPost={(postId, postType) => {
          setComposerKind(postType);
          setEditingShowroomPostId(postId);
          onChangeTab("add-post");
        }}
        onBack={() => {
          setSelectedShowroomPostId(null);
          setMeView("reviews");
        }}
      />
    ) : meView === "settings" ? (
      <MeSettingsScreen onBack={() => setMeView("home")} onLogout={onLogout} />
    ) : (
      <MeHomeScreen
        onLogout={onLogout}
        onOpenCollections={() => setMeView("collections")}
        onOpenLiked={() => setMeView("liked")}
        onOpenFollowers={() => setMeView("followers")}
        onOpenFollowing={() => setMeView("following")}
        onOpenPosts={() => setMeView("posts")}
        onOpenOrders={() => setMeView("orders")}
        onOpenReviews={() => setMeView("reviews")}
        onOpenSettings={() => setMeView("settings")}
      />
    );

  const renderContent = () => {
    switch (activeTab) {
      case "cars":
        return renderCarsScreen();
      case "showroom":
        return renderShowroomScreen();
      case "add-post":
        return renderAddPostScreen();
      case "messages":
        return renderMessagesScreen();
      case "me":
      default:
        return renderMeScreen();
    }
  };

  return (
    <View style={styles.container}>
      {activeTab === "cars" ||
      (activeTab === "showroom" && showroomView !== "feed") ||
      (activeTab === "messages" && messagesView === "thread") ||
      (activeTab === "me" && meView !== "home") ? (
        renderContent()
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {renderContent()}
        </ScrollView>
      )}

      {!(activeTab === "messages" && messagesView === "thread") &&
        !(activeTab === "me" && meView === "order-thread") && (
          <View style={styles.tabBarWrap}>
            <View style={styles.tabBar}>
              {mainTabs.map((tab) => {
                const active = activeTab === tab.key;
                const center = tab.key === "add-post";

                return (
                  <Pressable
                    key={tab.key}
                    style={[styles.tabButton, center && styles.centerTabButton]}
                    onPress={() => {
                      if (tab.key === "add-post") {
                        setComposerKind("selling");
                        setEditingShowroomPostId(null);
                      }
                      onChangeTab(tab.key);
                    }}
                  >
                    {tab.icon(
                      active,
                      tab.key === "messages" ? messagesUnreadCount : 0,
                    )}
                    <Text
                      style={[
                        styles.tabLabel,
                        active && styles.tabLabelActive,
                        center && styles.centerTabLabel,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 132,
    gap: 14,
  },
  heroCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 20,
    gap: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  heroEyebrow: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.1,
    textTransform: "uppercase",
  },
  heroTitle: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
  },
  heroCopy: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  segmentRow: {
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 6,
    flexDirection: "row",
    gap: 8,
    shadowColor: "#000000",
    shadowOpacity: 0.05,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  segmentButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentButtonActive: {
    backgroundColor: colors.secondarySoft,
  },
  segmentLabel: {
    color: colors.textMuted,
    fontSize: 14,
    fontWeight: "600",
  },
  segmentLabelActive: {
    color: colors.secondary,
  },
  placeholderGrid: {
    flexDirection: "row",
    gap: 12,
  },
  placeholderCard: {
    flex: 1,
    minHeight: 170,
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    gap: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  placeholderCardWide: {
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    gap: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  placeholderTitle: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "700",
  },
  placeholderCopy: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 21,
  },
  footerCard: {
    marginTop: 2,
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 18,
    gap: 14,
    shadowColor: "#000000",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 3,
  },
  footerTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
  },
  tabBarWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
  },
  tabBar: {
    backgroundColor: colors.surface,
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 8,
    paddingTop: 4,
    shadowColor: "#000000",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },
    elevation: 8,
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minHeight: 52,
  },
  centerTabButton: {
    marginTop: -24,
  },
  centerTabIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.secondary,
    shadowColor: "#000000",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  tabIconWrap: {
    minWidth: 28,
    minHeight: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  tabUnreadBadge: {
    position: "absolute",
    top: -6,
    right: -12,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: "#ff4b4b",
    alignItems: "center",
    justifyContent: "center",
  },
  tabUnreadBadgeText: {
    color: "#ffffff",
    fontSize: 10,
    fontWeight: "700",
  },
  tabLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "600",
  },
  tabLabelActive: {
    color: colors.secondary,
  },
  centerTabLabel: {
    marginTop: 1,
    color: colors.text,
  },
});
