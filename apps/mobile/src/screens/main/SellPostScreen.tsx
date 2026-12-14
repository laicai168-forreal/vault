import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import { prepareListingPhoto } from "../../services/listingPhotos";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { fetchMobileCars } from "../../services/carCatalog";
import { MobileCar } from "../../types/car";
import { SelectionField } from "../../components/SelectionField";
import { fetchMobileCurrentUserProfile } from "../../services/userProfile";
import {
  fetchMobileSellerProfile,
  MobileSellerProfile,
  saveMobileSellerProfile,
} from "../../services/sellerProfile";
import {
  createMobileShowroomImageUpload,
  createMobileShowroomPost,
  fetchMobileListingOrigin,
  fetchMobileShowroomPost,
  updateMobileShowroomPost,
} from "../../services/showroom";
import {
  CONDITIONS,
  normalizePostal,
  PROVINCES,
  priceCents,
  sellingError,
} from "../../services/sellingValidation";
import { MobileShowroomPost } from "../../types/showroom";
import { colors } from "../../theme/colors";

type Props = {
  postId?: string | null;
  onBack?: () => void;
  onSubmitted?: (post: MobileShowroomPost) => void;
};
type Photo = {
  id: string;
  uri: string;
  width?: number;
  height?: number;
  objectKey?: string;
  fileName: string;
  status: "ready" | "uploading" | "failed";
  error?: string;
};
type Form = {
  title: string;
  description: string;
  price: string;
  condition: string;
  postalCode: string;
  province: string;
  location: string;
  shippingSupported: boolean;
  pickupSupported: boolean;
  tags: string;
};
const empty: Form = {
  title: "",
  description: "",
  price: "",
  condition: "",
  postalCode: "",
  province: "",
  location: "",
  shippingSupported: true,
  pickupSupported: true,
  tags: "",
};
const ownedKey = (url: string) => {
  try {
    return new URL(url).pathname.replace(/^\/+/, "");
  } catch {
    return url;
  }
};

export function SellPostScreen({ postId, onBack, onSubmitted }: Props) {
  const [form, setForm] = useState<Form>(empty),
    [photos, setPhotos] = useState<Photo[]>([]),
    [profile, setProfile] = useState<MobileSellerProfile | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0),
    [loaded, setLoaded] = useState(false),
    [loading, setLoading] = useState(true),
    [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false),
    [error, setError] = useState(""),
    [progress, setProgress] = useState("");
  const [draftKey, setDraftKey] = useState(""),
    [draftReady, setDraftReady] = useState(false),
    [draftNotice, setDraftNotice] = useState(""),
    [saveDefault, setSaveDefault] = useState(false);
  const [catalogQuery, setCatalogQuery] = useState(""),
    [catalogResults, setCatalogResults] = useState<MobileCar[]>([]),
    [catalogBusy, setCatalogBusy] = useState(false),
    [catalogOpen, setCatalogOpen] = useState(false);
  const [carLabels, setCarLabels] = useState<Record<string, string>>({});
  const [carIds, setCarIds] = useState<string[]>([]),
    [legacyCurrency, setLegacyCurrency] = useState("CAD");
  const mounted = useRef(true),
    skipDraft = useRef(false),
    uploadLock = useRef(false),
    saveLock = useRef(false),
    draftLatest = useRef<{ key: string; value: string } | null>(null);
  const scroll = useRef<ScrollView>(null);
  const patch = (next: Partial<Form>) => setForm((v) => ({ ...v, ...next }));
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (!skipDraft.current && draftLatest.current)
        void AsyncStorage.setItem(
          draftLatest.current.key,
          draftLatest.current.value,
        );
    };
  }, []);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoaded(false);
    setError("");
    setDraftReady(false);
    draftLatest.current = null;
    skipDraft.current = false;
    async function load() {
      try {
        const me = await fetchMobileCurrentUserProfile();
        if (!me.id)
          throw new Error("Sign in again to load your seller profile.");
        const key = `@garajoy:selling-draft:${me.id}`;
        const defaults = await fetchMobileSellerProfile().catch(() => null);
        if (!active) return;
        setProfile(defaults);
        if (postId) {
          const [post, origin] = await Promise.all([
            fetchMobileShowroomPost(postId),
            fetchMobileListingOrigin(postId),
          ]);
          if (!active) return;
          if (post.post_type !== "selling" || post.author.id !== me.id)
            throw new Error("Only your own selling posts can be edited here.");
          const d = post.selling_details;
          setForm({
            title: post.title,
            description: post.description,
            price: d?.currency === "CAD" ? String(d.price) : "",
            condition: d?.condition || "",
            postalCode: origin.postalCode,
            province: origin.province,
            location: d?.location || "",
            shippingSupported: !!(
              d?.shippingSupported ?? d?.shipping_supported
            ),
            pickupSupported: d?.pickupSupported ?? d?.pickup_supported ?? true,
            tags: post.tags.join(" "),
          });
          setLegacyCurrency(d?.currency || "CAD");
          setCarIds(post.cars.map((c) => c.id));
          setCarLabels(
            Object.fromEntries(
              post.cars.map((c) => [c.id, c.title || c.originalId || c.id]),
            ),
          );
          setPhotos(
            [...post.images]
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((image, i) => ({
                id: ownedKey(image.imageUrl),
                objectKey: ownedKey(image.imageUrl),
                uri: image.imageUrl,
                fileName: `image-${i + 1}.jpg`,
                status: "ready",
              })),
          );
        } else {
          const raw = await AsyncStorage.getItem(key);
          if (!active) return;
          let draft: any = null;
          try {
            draft = raw ? JSON.parse(raw) : null;
          } catch {}
          if (
            draft &&
            Date.now() - draft.savedAt < 7 * 86400000 &&
            typeof draft.form?.title === "string"
          ) {
            setCarIds(Array.isArray(draft.carIds) ? draft.carIds : []);
            setCarLabels(draft.carLabels || {});
            setForm({ ...empty, ...draft.form });
            setPhotos(
              (Array.isArray(draft.photos) ? draft.photos : [])
                .filter(
                  (p: Photo) => p.status === "ready" && p.objectKey && p.uri,
                )
                .slice(0, 10),
            );
            setDraftNotice(
              "Your draft was restored. Check the photos before publishing.",
            );
          } else {
            setCarIds([]);
            setCarLabels({});
            setForm({
              ...empty,
              province: defaults?.province || "",
              postalCode: defaults?.postalCode || "",
            });
            setPhotos([]);
          }
          setDraftKey(key);
          setDraftReady(true);
        }
        if (active) setLoaded(true);
      } catch (e: any) {
        if (active) setError(e.message || "Could not load your listing.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [postId, loadAttempt]);
  useEffect(() => {
    if (!draftReady || !draftKey || postId || skipDraft.current) return;
    const value = JSON.stringify({
      form,
      carIds,
      carLabels,
      photos: photos.filter((p) => p.status === "ready"),
      savedAt: Date.now(),
    });
    draftLatest.current = { key: draftKey, value };
    const timer = setTimeout(() => {
      if (!skipDraft.current)
        void AsyncStorage.setItem(draftKey, value).catch(() => {});
    }, 400);
    return () => clearTimeout(timer);
  }, [form, photos, carIds, carLabels, draftReady, draftKey, postId]);
  function showError(message: string) {
    setError(message);
    scroll.current?.scrollTo({ y: 0, animated: true });
  }
  async function searchCatalog() {
    if (catalogBusy || !catalogQuery.trim()) return;
    setCatalogBusy(true);
    try {
      const result = await fetchMobileCars({
        keyword: catalogQuery.trim(),
        limit: 12,
      });
      if (mounted.current) setCatalogResults(result.items);
    } catch (e: any) {
      if (mounted.current)
        showError(e.message || "Could not search the catalog.");
    } finally {
      if (mounted.current) setCatalogBusy(false);
    }
  }
  async function uploadPhoto(photo: Photo) {
    setPhotos((current) =>
      current.map((p) =>
        p.id === photo.id ? { ...p, status: "uploading", error: undefined } : p,
      ),
    );
    try {
      const file = await prepareListingPhoto(photo);
      if (!mounted.current) return;
      const upload = await createMobileShowroomImageUpload({
        fileName: photo.fileName,
        contentType: "image/jpeg",
      });
      const blob = await (await fetch(file.uri)).blob();
      if (blob.size > 10 * 1024 * 1024)
        throw new Error("This photo is too large. Try a smaller photo.");
      const result = await fetch(upload.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": "image/jpeg" },
        body: blob,
      });
      if (!result.ok)
        throw new Error("Photo upload failed. Tap Retry to try again.");
      if (mounted.current)
        setPhotos((current) =>
          current.map((p) =>
            p.id === photo.id
              ? {
                  ...p,
                  uri: upload.fileUrl,
                  objectKey: upload.objectKey,
                  status: "ready",
                  error: undefined,
                }
              : p,
          ),
        );
    } catch (e: any) {
      if (mounted.current)
        setPhotos((current) =>
          current.map((p) =>
            p.id === photo.id
              ? { ...p, status: "failed", error: e.message || "Upload failed" }
              : p,
          ),
        );
    }
  }
  async function pick(source: "library" | "camera") {
    if (uploadLock.current || saveLock.current) return;
    if (photos.length >= 10) {
      showError("You can add up to 10 photos.");
      return;
    }
    uploadLock.current = true;
    setUploading(true);
    setError("");
    try {
      let result: ImagePicker.ImagePickerResult;
      if (source === "camera") {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            "Camera access",
            "Allow camera access in iPhone Settings, or choose photos instead.",
          );
          return;
        }
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ["images"],
          allowsEditing: false,
          quality: 1,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsMultipleSelection: true,
          selectionLimit: 10 - photos.length,
          allowsEditing: false,
          quality: 1,
          preferredAssetRepresentationMode:
            ImagePicker.UIImagePickerPreferredAssetRepresentationMode
              .Compatible,
        });
      }
      if (result.canceled || !mounted.current) return;
      const chosen = result.assets.slice(0, 10 - photos.length).map((a, i) => ({
        id: `${Date.now()}-${i}-${Math.random()}`,
        uri: a.uri,
        width: a.width,
        height: a.height,
        fileName: `garajoy-${Date.now()}-${i}.jpg`,
        status: "uploading" as const,
      }));
      setPhotos((current) => [...current, ...chosen]);
      for (let i = 0; i < chosen.length; i++) {
        if (!mounted.current) break;
        setProgress(`Uploading photo ${i + 1} of ${chosen.length}…`);
        await uploadPhoto(chosen[i]);
      }
    } catch (e: any) {
      if (mounted.current)
        showError(e.message || "Could not open your photos.");
    } finally {
      uploadLock.current = false;
      if (mounted.current) {
        setUploading(false);
        setProgress("");
      }
    }
  }
  async function retry(photo: Photo) {
    if (uploadLock.current || saveLock.current) return;
    uploadLock.current = true;
    setUploading(true);
    try {
      await uploadPhoto(photo);
    } finally {
      uploadLock.current = false;
      if (mounted.current) setUploading(false);
    }
  }
  function move(index: number) {
    if (index === 0) return;
    setPhotos((current) => {
      const next = [...current];
      [next[0], next[index]] = [next[index], next[0]];
      return next;
    });
  }
  async function publish() {
    if (saveLock.current || uploadLock.current || !loaded) return;
    const invalid = sellingError({ ...form, imageCount: photos.length });
    if (invalid) {
      showError(invalid);
      return;
    }
    if (photos.some((p) => p.status !== "ready" || !p.objectKey)) {
      showError("Retry or remove failed photos before publishing.");
      return;
    }
    saveLock.current = true;
    setBusy(true);
    setError("");
    try {
      if (saveDefault)
        await saveMobileSellerProfile({
          enabled: profile?.enabled ?? true,
          country: "CA",
          province: form.province,
          postalCode: normalizePostal(form.postalCode),
        });
      const payload = {
        postType: "selling" as const,
        title: form.title.trim(),
        description: form.description.trim(),
        visibility: "public" as const,
        tags: [
          ...new Set(
            form.tags
              .split(/[\s,]+/)
              .map((t) => t.replace(/^#+/, ""))
              .filter(Boolean),
          ),
        ].slice(0, 10),
        carIds,
        images: photos.map((p, i) => ({
          objectKey: p.objectKey!,
          fileName: p.fileName,
          sortOrder: i,
        })),
        sellingDetails: {
          price: priceCents(form.price)! / 100,
          currency: "CAD",
          condition: form.condition,
          location: form.location.trim() || null,
          shippingSupported: form.shippingSupported,
          pickupSupported: form.pickupSupported,
          postalCode: normalizePostal(form.postalCode),
          province: form.province,
        },
      };
      const saved = postId
        ? await updateMobileShowroomPost(postId, payload)
        : await createMobileShowroomPost(payload);
      skipDraft.current = true;
      draftLatest.current = null;
      if (draftKey) await AsyncStorage.removeItem(draftKey).catch(() => {});
      Alert.alert(
        postId ? "Listing updated" : "Your listing is live",
        "You can find this item in Garajoy Marketplace and your posts.",
      );
      onSubmitted?.(saved);
    } catch (e: any) {
      showError(
        e.message ||
          "Could not publish. Your draft and uploaded photos are kept.",
      );
    } finally {
      saveLock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  if (loading)
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.hint}>Loading your listing…</Text>
      </View>
    );
  const disabled = busy || uploading || !loaded;
  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={8}
    >
      <ScrollView
        ref={scroll}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.heading}>
          {onBack && (
            <Pressable
              accessibilityLabel="Back"
              onPress={onBack}
              disabled={busy}
            >
              <Ionicons name="chevron-back" size={24} color={colors.primary} />
            </Pressable>
          )}
          <View>
            <Text style={styles.eyebrow}>GARAJOY · SELL</Text>
            <Text style={styles.title}>
              {postId ? "Edit your listing" : "Find it a new home"}
            </Text>
          </View>
        </View>
        <Text style={styles.intro}>
          Photos, an honest description, and a fair price. Sell something new or
          preowned from your own storefront.
        </Text>
        {!!error && (
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
        )}
        {!loaded && (
          <Pressable
            onPress={() => setLoadAttempt((v) => v + 1)}
            style={styles.camera}
          >
            <Text style={styles.link}>Retry loading</Text>
          </Pressable>
        )}
        {!!draftNotice && <Text style={styles.hint}>{draftNotice}</Text>}
        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.sectionTitle}>Photos</Text>
            <Text style={styles.hint}>
              {photos.length}/10 · First photo is the cover
            </Text>
          </View>
          <View style={styles.photoGrid}>
            {photos.map((p, i) => (
              <View key={p.id} style={styles.photo}>
                <Image source={{ uri: p.uri }} style={styles.photoImage} />
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {i === 0 ? "Cover" : i + 1}
                  </Text>
                </View>
                {!disabled && (
                  <Pressable
                    accessibilityLabel={`Remove photo ${i + 1}`}
                    style={styles.remove}
                    onPress={() =>
                      setPhotos((current) =>
                        current.filter((item) => item.id !== p.id),
                      )
                    }
                  >
                    <Ionicons name="close-circle" size={25} color="#fff" />
                  </Pressable>
                )}
                {p.status === "uploading" ? (
                  <View style={styles.photoOverlay}>
                    <ActivityIndicator color="#fff" />
                  </View>
                ) : p.status === "failed" ? (
                  <Pressable
                    accessibilityLabel={`Retry photo ${i + 1}`}
                    style={styles.photoOverlay}
                    onPress={() => void retry(p)}
                  >
                    <Text style={styles.badgeText}>Upload failed · Retry</Text>
                  </Pressable>
                ) : (
                  i > 0 &&
                  !disabled && (
                    <Pressable
                      style={styles.coverButton}
                      onPress={() => move(i)}
                    >
                      <Text style={styles.badgeText}>Make cover</Text>
                    </Pressable>
                  )
                )}
              </View>
            ))}
            {photos.length < 10 && (
              <Pressable
                accessibilityLabel="Choose listing photos"
                disabled={disabled}
                style={styles.addPhoto}
                onPress={() => void pick("library")}
              >
                <Ionicons
                  name="images-outline"
                  size={27}
                  color={colors.primary}
                />
                <Text style={styles.photoLabel}>Add photos</Text>
              </Pressable>
            )}
          </View>
          <Pressable
            disabled={disabled || photos.length >= 10}
            style={styles.camera}
            onPress={() => void pick("camera")}
          >
            <Ionicons name="camera-outline" size={19} color={colors.primary} />
            <Text style={styles.link}>Take a photo</Text>
          </Pressable>
          <Text style={styles.hint}>
            {progress ||
              "Add your own photos, including any flaws. Tap Make cover to choose the first photo."}
          </Text>
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>About your item</Text>
          <Text style={styles.label}>Title</Text>
          <TextInput
            accessibilityLabel="Listing title"
            editable={!busy}
            style={styles.input}
            value={form.title}
            onChangeText={(title) => patch({ title })}
            maxLength={120}
            placeholder="What are you selling?"
            placeholderTextColor={colors.textMuted}
          />
          <Text style={styles.label}>Description</Text>
          <TextInput
            accessibilityLabel="Listing description"
            editable={!busy}
            style={[styles.input, styles.textarea]}
            value={form.description}
            onChangeText={(description) => patch({ description })}
            multiline
            textAlignVertical="top"
            maxLength={2000}
            placeholder="Condition, what is included, and anything a buyer should know"
            placeholderTextColor={colors.textMuted}
          />
          <SelectionField
            label="Condition"
            value={form.condition}
            options={[
              ...CONDITIONS.map((value) => ({ value, label: value })),
              ...(form.condition && !CONDITIONS.includes(form.condition as any)
                ? [{ value: form.condition, label: form.condition }]
                : []),
            ]}
            onChange={(condition) => patch({ condition })}
            disabled={busy}
          />
          <Text style={styles.label}>Price · CAD</Text>
          <TextInput
            accessibilityLabel="Price in Canadian dollars"
            editable={!busy}
            style={styles.input}
            value={form.price}
            onChangeText={(price) =>
              patch({ price: price.startsWith("-") ? "0" : price })
            }
            keyboardType="decimal-pad"
            maxLength={10}
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
          />
          <Text style={styles.hint}>
            Canadian dollars. Up to two decimal places; price must be above
            zero.
          </Text>
          {legacyCurrency !== "CAD" && (
            <Text style={styles.error}>
              This older listing used {legacyCurrency}. Enter its new CAD price;
              no conversion is automatic.
            </Text>
          )}
          <Text style={styles.label}>Tags (optional)</Text>
          <TextInput
            accessibilityLabel="Listing tags"
            editable={!busy}
            style={styles.input}
            value={form.tags}
            onChangeText={(tags) => patch({ tags })}
            placeholder="diecast, minigt, collectibles"
            placeholderTextColor={colors.textMuted}
            maxLength={250}
          />
          {!!carIds.length && (
            <Text style={styles.hint}>
              {carIds.length} catalog link{carIds.length === 1 ? "" : "s"}{" "}
              retained from this listing.
            </Text>
          )}
        </View>
        <View style={styles.card}>
          <Pressable
            onPress={() => setCatalogOpen((v) => !v)}
            style={styles.row}
          >
            <Text style={styles.sectionTitle}>
              Link diecast catalog (optional)
            </Text>
            <Ionicons
              name={catalogOpen ? "chevron-up" : "chevron-down"}
              color={colors.primary}
              size={20}
            />
          </Pressable>
          {!!carIds.length && (
            <View>
              {carIds.map((id) => (
                <Pressable
                  key={id}
                  disabled={busy}
                  onPress={() =>
                    setCarIds((current) =>
                      current.filter((item) => item !== id),
                    )
                  }
                  style={[styles.camera, { justifyContent: "space-between" }]}
                >
                  <Text style={[styles.link, { flex: 1 }]}>
                    {carLabels[id] || "Linked catalog item"}
                  </Text>
                  <Ionicons
                    name="close-circle-outline"
                    size={22}
                    color={colors.primary}
                  />
                </Pressable>
              ))}
              <Text style={styles.hint}>Tap a linked item to remove it.</Text>
            </View>
          )}
          {catalogOpen && (
            <>
              <Text style={styles.hint}>
                Selling a diecast? Connect it to its catalog entry so collectors
                can find it.
              </Text>
              <TextInput
                accessibilityLabel="Search diecast catalog"
                editable={!busy}
                style={[styles.input, { marginTop: 12 }]}
                value={catalogQuery}
                onChangeText={setCatalogQuery}
                placeholder="Search by model or brand"
                returnKeyType="search"
                onSubmitEditing={() => void searchCatalog()}
              />
              <Pressable
                style={styles.camera}
                disabled={busy || catalogBusy || !catalogQuery.trim()}
                onPress={() => void searchCatalog()}
              >
                <Text style={styles.link}>
                  {catalogBusy ? "Searching…" : "Search catalog"}
                </Text>
              </Pressable>
              {catalogResults
                .filter((car) => !carIds.includes(car.id))
                .map((car) => (
                  <Pressable
                    key={car.id}
                    disabled={busy}
                    style={styles.camera}
                    onPress={() => {
                      setCarIds((current) => [...current, car.id]);
                      setCarLabels((current) => ({
                        ...current,
                        [car.id]: car.title || car.original_id || car.id,
                      }));
                    }}
                  >
                    <Ionicons
                      name="add-circle-outline"
                      size={21}
                      color={colors.primary}
                    />
                    <Text style={[styles.link, { flex: 1 }]}>
                      {car.title || car.original_id || "Catalog item"}
                    </Text>
                  </Pressable>
                ))}
            </>
          )}
        </View>
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Location & delivery</Text>
          <Text style={styles.hint}>
            Your seller postcode is prefilled when available. This is the item’s
            origin, not the buyer’s delivery address.
          </Text>
          <SelectionField
            label="Province or territory"
            value={form.province}
            options={PROVINCES}
            onChange={(province) => patch({ province })}
            disabled={busy}
          />
          <Text style={styles.label}>Postal code</Text>
          <TextInput
            accessibilityLabel="Item postal code"
            editable={!busy}
            style={styles.input}
            value={form.postalCode}
            onChangeText={(postalCode) => patch({ postalCode })}
            onBlur={() =>
              patch({ postalCode: normalizePostal(form.postalCode) })
            }
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={7}
            placeholder="V6B 1A1"
            placeholderTextColor={colors.textMuted}
          />
          <Text style={styles.label}>City or area (optional)</Text>
          <TextInput
            editable={!busy}
            style={styles.input}
            value={form.location}
            onChangeText={(location) => patch({ location })}
            placeholder="e.g. Coquitlam"
            placeholderTextColor={colors.textMuted}
            maxLength={100}
          />
          <View style={styles.toggle}>
            <View style={styles.toggleCopy}>
              <Text style={styles.label}>Shipping available</Text>
              <Text style={styles.hint}>
                Buyers can request a shipping quote and bundle your items.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Shipping available"
              disabled={busy}
              value={form.shippingSupported}
              onValueChange={(shippingSupported) =>
                patch({ shippingSupported })
              }
              trackColor={{ true: colors.primarySoft, false: "#ddd" }}
              thumbColor={form.shippingSupported ? colors.primary : "#fff"}
            />
          </View>
          <View style={styles.toggle}>
            <View style={styles.toggleCopy}>
              <Text style={styles.label}>Local meetup available</Text>
              <Text style={styles.hint}>
                Arrange the place and time in Garajoy chat.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Local meetup available"
              disabled={busy}
              value={form.pickupSupported}
              onValueChange={(pickupSupported) => patch({ pickupSupported })}
              trackColor={{ true: colors.primarySoft, false: "#ddd" }}
              thumbColor={form.pickupSupported ? colors.primary : "#fff"}
            />
          </View>
          <View style={styles.toggle}>
            <View style={styles.toggleCopy}>
              <Text style={styles.label}>Save as my seller default</Text>
              <Text style={styles.hint}>
                Reuse this postcode and province for future listings.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Save seller location default"
              disabled={busy}
              value={saveDefault}
              onValueChange={setSaveDefault}
              trackColor={{ true: colors.primarySoft, false: "#ddd" }}
              thumbColor={saveDefault ? colors.primary : "#fff"}
            />
          </View>
        </View>
        <Text style={styles.hint}>
          Publishing makes this listing visible on Garajoy’s website and app.
          Payment setup can be completed separately.
        </Text>
      </ScrollView>
      <View style={styles.footer}>
        <Text style={styles.footerNote}>
          {postId
            ? "Review your changes"
            : draftReady
              ? "Draft saved on this phone"
              : "Your storefront"}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            postId ? "Save listing changes" : "Publish selling post"
          }
          style={[styles.publish, disabled && styles.disabled]}
          disabled={disabled}
          onPress={() => void publish()}
        >
          {busy ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.publishText}>
              {uploading
                ? "Uploading photos…"
                : postId
                  ? "Save changes"
                  : "Publish listing"}
            </Text>
          )}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surfaceMuted },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  content: { padding: 16, gap: 16, paddingBottom: 24 },
  heading: { flexDirection: "row", gap: 10, alignItems: "center" },
  eyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 2,
    color: colors.primary,
  },
  title: { fontSize: 27, fontWeight: "700", color: colors.text },
  intro: { fontSize: 15, lineHeight: 22, color: colors.textMuted },
  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.borderSoft,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.primary,
    marginBottom: 12,
  },
  label: {
    fontWeight: "600",
    fontSize: 14,
    color: colors.text,
    marginBottom: 7,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.primarySoft,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: colors.text,
    backgroundColor: "#fff",
    minHeight: 48,
    marginBottom: 14,
  },
  textarea: { minHeight: 120 },
  hint: { fontSize: 12, lineHeight: 18, color: colors.textMuted },
  error: {
    color: "#ae2929",
    fontSize: 14,
    lineHeight: 21,
    backgroundColor: "#fff1ed",
    padding: 12,
    borderRadius: 12,
  },
  photoGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  photo: {
    width: "30%",
    aspectRatio: 1,
    borderRadius: 12,
    overflow: "hidden",
    backgroundColor: colors.primarySoft,
  },
  photoImage: { width: "100%", height: "100%" },
  addPhoto: {
    width: "30%",
    aspectRatio: 1,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.primarySoft,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: colors.surfaceMuted,
  },
  photoLabel: { fontSize: 11, fontWeight: "600", color: colors.primary },
  badge: {
    position: "absolute",
    left: 4,
    top: 4,
    padding: 4,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  badgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  remove: { position: "absolute", right: 2, top: 2 },
  photoOverlay: {
    position: "absolute",
    inset: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,.55)",
  },
  coverButton: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 5,
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,.65)",
  },
  camera: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingVertical: 14,
  },
  link: { fontSize: 14, fontWeight: "600", color: colors.primary },
  toggle: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
  },
  toggleCopy: { flex: 1 },
  footer: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: colors.borderSoft,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    justifyContent: "space-between",
  },
  footerNote: { fontSize: 11, color: colors.textMuted, flex: 1 },
  publish: {
    backgroundColor: colors.primary,
    borderRadius: 26,
    minHeight: 50,
    paddingVertical: 14,
    paddingHorizontal: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  publishText: { color: "#fff", fontSize: 16, fontWeight: "700" },
  disabled: { opacity: 0.5 },
});
