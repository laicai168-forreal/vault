import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { createMarketplaceOrder } from "../api/commerceApi";
import { getShowroomPost } from "../api/showroomApi";
import { ShowroomPost } from "../types/Showroom";
import RequireAuth from "../layout/RequireAuth";
import PurchasePanel from "./PurchasePanel";
import CartPage from "./CartPage";
import CheckoutPage from "./CheckoutPage";
import BundleChatContext from "./BundleChatContext";
import { addToCart, parseCart, setCartQuantity } from "./cart";
import { groupListings } from "./listings";

jest.mock("../api/commerceApi", () => ({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}), createMarketplaceOrder: jest.fn(), commerceError: (error: Error) => error.message }));

jest.mock("../api/showroomApi", () => ({ getShowroomPost: jest.fn() }));
const one = "11111111-1111-4111-8111-111111111111";
const two = "22222222-2222-4222-8222-222222222222";
const three = "33333333-3333-4333-8333-333333333333";
function listing(id = one, seller = "seller", currency = "CAD", price = 10.10): ShowroomPost {
    return { id, author: { id: seller, username: seller }, post_type: "selling", status: "published", visibility: "public", title: `Find ${id}`, description: "A treasure", images: [], tags: [], cars: [], like_count: 0, comment_count: 0, image_count: 0, selling_details: { price, currency, shipping_supported: true, selling_status: "available" } };
}
function Destination() { const loc = useLocation(); return <div>Destination: {loc.pathname}{loc.search} Return: {loc.state?.returnTo}</div>; }
function view(component: React.ReactNode, path = "/", signedIn = true, userId = "buyer") {
    const store = configureStore({ reducer: { auth: () => ({ isAuthenticated: signedIn }), user: () => ({ currentUser: signedIn ? { id: userId } : undefined }) } });
    const dispatch=jest.spyOn(store,'dispatch');
    return Object.assign(render(<Provider store={store}><MemoryRouter initialEntries={[path]}><Routes><Route path="/" element={component} /><Route path="/checkout" element={path === "/" ? <Destination /> : component} /><Route path="/login" element={<Destination />} /><Route path="/cart" element={<Destination />} /><Route path="/purchases/:orderId" element={<Destination />} /></Routes></MemoryRouter></Provider>),{dispatch});
}
beforeEach(() => { localStorage.clear(); jest.resetAllMocks(); });

test("adding twice saves one listing ID, preserves it on reload and updates the button", async () => {
    (getShowroomPost as jest.Mock).mockResolvedValue(listing());
    view(<PurchasePanel post={listing()} />);
    fireEvent.click(screen.getByRole("button", { name: "Add to cart" }));
    await waitFor(()=>expect(screen.getByRole("button",{name:"Added to cart"})).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Added to cart" }));
    await waitFor(()=>expect(getShowroomPost).toHaveBeenCalledTimes(2));
    expect(JSON.parse(localStorage.getItem("garajoy.cart.v1") || "[]")).toEqual([one]);
    expect(screen.getByRole("link", { name: "View cart" })).toBeInTheDocument();
    expect(parseCart(localStorage.getItem("garajoy.cart.v1") || "")).toEqual([one]);
});
test("Buy now sends a guest to sign-in with the exact item checkout destination", () => {
    const page=view(<PurchasePanel post={listing()} />, "/", false);
    fireEvent.click(screen.getByRole("button", { name: "Buy now" }));
    expect(page.dispatch).toHaveBeenCalledWith({type:'auth/showLoginModal',payload:`/checkout?items=${one}`});
    expect(screen.queryByText(/Destination: \/login/)).not.toBeInTheDocument();
});
test("owners cannot purchase their own listing and sold listings cannot be bought", () => {
    const rendered = view(<PurchasePanel post={listing(one, "buyer")} />);
    expect(screen.queryByRole("button", { name: "Buy now" })).not.toBeInTheDocument();
    rendered.unmount();
    const sold = listing(); sold.selling_details!.selling_status = "sold";
    view(<PurchasePanel post={sold} />);
    expect(screen.getByRole("button", { name: "Buy now" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add to cart" })).toBeDisabled();
});
test("cart uses fresh API prices, excludes sold items from subtotal and supports removal", async () => {
    addToCart(one); addToCart(two);
    const sold = listing(two); sold.selling_details!.selling_status = "sold";
    (getShowroomPost as jest.Mock).mockImplementation((id: string) => Promise.resolve(id === one ? listing(one, "seller", "CAD", 17.35) : sold));
    view(<CartPage />);
    expect(await screen.findByText("CAD 17.35", { selector: ".summary-amount" })).toBeInTheDocument();
    expect(screen.getByText("Sold")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Remove" })[1]);
    expect(parseCart(localStorage.getItem("garajoy.cart.v1") || "")).toEqual([one]);
    expect(await screen.findByText("CAD 17.35", { selector: ".summary-amount" })).toBeInTheDocument();
});
test("currencies and sellers have separate groups and cents sum accurately", () => {
    const groups = groupListings([listing(), listing(two, "seller", "CAD", 0.20), listing(three, "seller", "USD", 15), listing("four", "other", "CAD", 20)]);
    expect(groups).toHaveLength(3);
    expect(groups[0].subtotal).toBe(1030);
});
test("checkout merges a seller’s items into one block and separates another seller", async () => {
    const fixtures = [listing(one), listing(two, "seller", "CAD", 4.90), listing(three, "other", "CAD", 15)];
    (getShowroomPost as jest.Mock).mockImplementation((id: string) => Promise.resolve(fixtures.find(post => post.id === id)));
    view(<CheckoutPage />, `/checkout?items=${one},${two},${three}`);
    const first = await screen.findByRole("region", { name: "Seller bundle: seller (CAD)" });
    const second = screen.getByRole("region", { name: "Seller bundle: other (CAD)" });
    expect(within(first).getAllByRole("article")).toHaveLength(2);
    expect(within(second).getAllByRole("article")).toHaveLength(1);
    expect(within(first).getAllByText("Combined shipping (one quote)")).toHaveLength(1);
    expect(within(second).getAllByText("Shipping")).toHaveLength(1);
    expect(within(first).getByText("CAD 15.00", { selector: "dd" })).toBeInTheDocument();
    expect(within(first).getAllByText("Request a delivery quote for this bundle")).toHaveLength(1);
    expect(within(second).getAllByText("Request a shipping quote")).toHaveLength(1);
});
test("cart checkboxes keep only selected items in the seller bundles passed to checkout", async () => {
    const fixtures = [listing(one), listing(two), listing(three, "other")];
    fixtures.forEach(post => addToCart(post.id));
    (getShowroomPost as jest.Mock).mockImplementation((id: string) => Promise.resolve(fixtures.find(post => post.id === id)));
    view(<CartPage />);
    const checkbox = await screen.findByRole("checkbox", { name: `Select Find ${two}` });
    fireEvent.click(checkbox);
    expect(screen.getByRole("checkbox", { name: "Select all from seller (CAD)" })).toBePartiallyChecked();
    fireEvent.click(screen.getByRole("button", { name: "Checkout selected" }));
    const search = new URLSearchParams({ items: `${one},${three}` });
    expect(screen.getByText(`Destination: /checkout?${search} Return:`)).toBeInTheDocument();
});
test("selecting one seller’s bundle does not select another seller’s items", async () => {
    const fixtures = [listing(one), listing(two), listing(three, "other")];
    fixtures.forEach(post => addToCart(post.id));
    (getShowroomPost as jest.Mock).mockImplementation((id: string) => Promise.resolve(fixtures.find(post => post.id === id)));
    view(<CartPage />);
    const seller = await screen.findByRole("checkbox", { name: "Select all from seller (CAD)" });
    fireEvent.click(seller);
    expect(screen.getByRole("checkbox", { name: `Select Find ${one}` })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: `Select Find ${two}` })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: `Select Find ${three}` })).toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "Select all available items" }));
    expect(screen.getByRole("checkbox", { name: `Select Find ${one}` })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: `Select Find ${two}` })).toBeChecked();
});
test("same seller with different currencies stays in separate checkout blocks", async () => {
    const fixtures = [listing(one), listing(two, "seller", "USD")];
    (getShowroomPost as jest.Mock).mockImplementation((id: string) => Promise.resolve(fixtures.find(post => post.id === id)));
    view(<CheckoutPage />, `/checkout?items=${one},${two}`);
    expect(await screen.findByRole("region", { name: "Seller bundle: seller (CAD)" })).toBeInTheDocument();
    const usd = screen.getByRole("region", { name: "Seller bundle: seller (USD)" });
    expect(within(usd).queryByRole("button", { name: "Request a quote" })).not.toBeInTheDocument();
});
test("checkout shows unknown shipping explicitly and cannot claim a paid order", async () => {
    (getShowroomPost as jest.Mock).mockResolvedValue(listing());
    view(<CheckoutPage />, `/checkout?items=${one}`);
    expect(await screen.findByText("Order review")).toBeInTheDocument();
    expect(screen.getByText("Confirm delivery before paying")).toBeInTheDocument();
    expect(screen.getAllByText("To be confirmed")).toHaveLength(2);
    expect(screen.getByText(/No new order has been placed/)).toBeInTheDocument();
});
test("transient API errors block checkout rather than dropping a failed item", async () => {
    (getShowroomPost as jest.Mock).mockImplementation((id: string) => id === one ? Promise.resolve(listing()) : Promise.reject(new Error("offline")));
    view(<CheckoutPage />, `/checkout?items=${one},${two}`);
    expect(await screen.findByRole("alert")).toHaveTextContent("couldn’t refresh all listings");
    expect(screen.queryByText("Order review")).not.toBeInTheDocument();
});
test("a listing becoming sold blocks a fresh checkout review", async () => {
    const sold = listing(); sold.selling_details!.selling_status = "sold";
    (getShowroomPost as jest.Mock).mockResolvedValue(sold);
    view(<CheckoutPage />, `/checkout?items=${one}`);
    expect(await screen.findByText("Nothing in this bundle is available. Remove unavailable items or refresh their status.")).toBeInTheDocument();
    expect(screen.getByText("Sold")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Request a delivery quote for this bundle"));
    expect(screen.getByRole("button",{name:"Request a quote"})).toBeDisabled();
});
test("bundle chat keeps purchase/cart actions without asking users to send a generated draft", async () => {
    (getShowroomPost as jest.Mock).mockImplementation((id:string)=>Promise.resolve(listing(id)));
    const onDraft=jest.fn();view(<BundleChatContext value={`${one},${two}`} sellerId="seller" viewerId="buyer" emptyDraft onDraft={onDraft}/>);
    expect(await screen.findByRole('button',{name:'Add to cart'})).toBeInTheDocument();
    expect(screen.getByRole('link',{name:'Buy now'})).toHaveAttribute('href',`/checkout?items=${one}%2C${two}`);
    expect(screen.queryByRole('button',{name:'Draft bundle message'})).not.toBeInTheDocument();expect(onDraft).not.toHaveBeenCalled();
});
test("protected checkout preserves destination when signed out", () => {
    view(<RequireAuth><CheckoutPage /></RequireAuth>, `/checkout?items=${one}`, false);
    expect(screen.getByText(`Destination: /login Return: /checkout?items=${one}`)).toBeInTheDocument();
    expect(getShowroomPost).not.toHaveBeenCalled();
});
test("corrupt browser storage does not break the cart", () => {
    expect(parseCart("bad json")).toEqual([]);
    expect(parseCart(JSON.stringify([one, one, null, {}, "bad-id"]))).toEqual([one]);
});


test("a seller bundle submits all its selected items in one quote request, without another seller’s items", async () => {
    const fixtures = [listing(one), listing(two), listing(three, "other")];
    (getShowroomPost as jest.Mock).mockImplementation((id: string) => Promise.resolve(fixtures.find(post => post.id === id)));
    (createMarketplaceOrder as jest.Mock).mockResolvedValue({ id: three });
    Object.defineProperty(window, "crypto", { configurable: true, value: {
        subtle: { digest: jest.fn().mockResolvedValue(new Uint8Array([1, 2]).buffer) },
        randomUUID: jest.fn().mockReturnValue("44444444-4444-4444-8444-444444444444"),
    } });
    sessionStorage.clear();
    view(<CheckoutPage />, `/checkout?items=${one},${two},${three}`);
    const bundle = await screen.findByRole("region", { name: "Seller bundle: seller (CAD)" });
    fireEvent.click(within(bundle).getByText("Request a delivery quote for this bundle"));
    fireEvent.change(within(bundle).getByLabelText("Province or territory"), { target: { value: "BC" } });
    fireEvent.change(within(bundle).getByLabelText("Postal code"), { target: { value: "V6B1A1" } });
    fireEvent.click(within(bundle).getByRole("button", { name: "Request a quote" }));
    expect(await screen.findByText(`Destination: /purchases/${three} Return:`)).toBeInTheDocument();
    expect(createMarketplaceOrder).toHaveBeenCalledTimes(1);
    expect((createMarketplaceOrder as jest.Mock).mock.calls[0][0].itemIds).toEqual([one, two]);
});


test('refresh retains unavailable rows, excludes them from totals and removes them only on request',async()=>{
    const a=listing(one,'seller','CAD',1),b=listing(two,'seller','CAD',5);
    (getShowroomPost as jest.Mock).mockImplementation((id:string)=>Promise.resolve(id===one?a:b));
    view(<CheckoutPage/>,`/checkout?items=${one},${two}`);
    const panel=await screen.findByRole('region',{name:'Seller bundle: seller (CAD)'});
    expect(within(panel).getAllByRole('article')).toHaveLength(2);
    a.selling_details!.selling_status='unavailable';
    fireEvent.click(screen.getByRole('button',{name:'Refresh item status'}));
    const unavailable=await screen.findByText('Currently unavailable');
    expect(unavailable.closest('article')).toHaveClass('unavailable');
    const fresh=screen.getByRole('region',{name:'Seller bundle: seller (CAD)'});
    expect(within(fresh).getAllByRole('article')).toHaveLength(2);
    expect(within(fresh).getByText('CAD 5.00',{selector:'.checkout-total strong'})).toBeInTheDocument();
    const chat=new URL(within(fresh).getByRole('link',{name:'Chat about shipping'}).getAttribute('href')!,'https://garajoy.com');
    expect(chat.searchParams.get('showroomPostId')).toBe(two);expect(chat.searchParams.get('bundle')).toBe(two);
    fireEvent.click(within(fresh).getByRole('button',{name:'Remove unavailable item'}));
    await waitFor(()=>expect(screen.queryByText('Currently unavailable')).not.toBeInTheDocument());
});

test('the chat purchase panel keeps buying actions without a redundant chat button',()=>{
 view(<PurchasePanel post={listing()} hideChat/>);
 expect(screen.getByRole('button',{name:'Buy now'})).toBeInTheDocument();expect(screen.getByRole('button',{name:'Add to cart'})).toBeInTheDocument();
 expect(screen.queryByRole('button',{name:'Chat with seller'})).not.toBeInTheDocument();
});

test('stale detail cannot add a newly pending listing to cart',async()=>{
 const pending=listing();pending.selling_details!.selling_status='pending';
 (getShowroomPost as jest.Mock).mockResolvedValue(pending);
 view(<PurchasePanel post={listing()}/>);
 fireEvent.click(screen.getByRole('button',{name:'Add to cart'}));
 expect(await screen.findByText(/held for another buyer/,{selector:'p[role="status"]'})).toBeInTheDocument();
 expect(parseCart(localStorage.getItem('garajoy.cart.v1')||'')).toEqual([]);
 expect(screen.getByRole('button',{name:'Buy now'})).toBeDisabled();
});

test('checkout totals use unit quantities and expose inventory controls',async()=>{
 const post=listing();post.selling_details!.quantity=5;post.selling_details!.availableQuantity=5;
 (getShowroomPost as jest.Mock).mockResolvedValue(post);setCartQuantity(one,3);
 view(<CheckoutPage/>,`/checkout?items=${one}`);
 const summary=await screen.findByRole('complementary',{name:'Summary for seller (CAD)'});
 expect(within(summary).getByText('CAD 30.30',{selector:'strong'})).toBeInTheDocument();
 expect(screen.getByRole('textbox',{name:`Quantity for ${post.title}`})).toHaveValue('3');
 fireEvent.click(screen.getByRole('button',{name:`Decrease quantity for ${post.title}`}));
 await waitFor(()=>expect(within(summary).getByText('CAD 20.20',{selector:'strong'})).toBeInTheDocument());
});
