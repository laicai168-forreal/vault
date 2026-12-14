import { ShowroomPost } from "../types/Showroom";

export function money(cents: number, currency: string) {
    try { return new Intl.NumberFormat("en-CA", { style: "currency", currency, currencyDisplay: "code" }).format(cents / 100); }
    catch { return `${currency} ${(cents / 100).toFixed(2)}`; }
}
export function priceInCents(post: ShowroomPost): number | null {
    const price = Number(post.selling_details?.price);
    return Number.isFinite(price) && price > 0 && Number.isSafeInteger(Math.round(price * 100)) ? Math.round(price * 100) : null;
}
export function unavailableReason(post: ShowroomPost, buyerId?: string): string | null {
    if (post.status !== "published" || post.visibility !== "public" || post.post_type !== "selling") return "No longer for sale";
    if (post.author.id === buyerId) return "This is your listing";
    const status = post.selling_details?.sellingStatus || post.selling_details?.selling_status;
    if (status !== "available") return status === "sold" ? "Sold" : status === "pending" ? "Pending — held for another buyer. You can keep it in your cart and check again later." : "Currently unavailable";
    if (priceInCents(post) === null || !/^[A-Z]{3}$/.test(post.selling_details?.currency || "")) return "Price unavailable";
    return null;
}
export type SellerGroup = { key: string; seller: ShowroomPost["author"]; currency: string; items: ShowroomPost[]; subtotal: number; shippingSupported: boolean; pickupSupported:boolean };
export function groupListings(posts: ShowroomPost[]): SellerGroup[] {
    const groups = new Map<string, SellerGroup>();
    posts.forEach(post => {
        const currency = post.selling_details?.currency || "USD";
        const key = `${post.author.id}:${currency}`;
        const group = groups.get(key) || { key, seller: post.author, currency, items: [], subtotal: 0, shippingSupported: true, pickupSupported:true };
        group.items.push(post);
        group.subtotal += priceInCents(post) || 0;
        group.shippingSupported = group.shippingSupported && !!(post.selling_details?.shippingSupported ?? post.selling_details?.shipping_supported);
        group.pickupSupported = group.pickupSupported && (post.selling_details?.pickupSupported ?? post.selling_details?.pickup_supported ?? true);
        groups.set(key, group);
    });
    return Array.from(groups.values());
}
export function checkoutPath(group: SellerGroup) {
    return `/checkout?${new URLSearchParams({ items: group.items.map(item => item.id).join(",") })}`;
}
