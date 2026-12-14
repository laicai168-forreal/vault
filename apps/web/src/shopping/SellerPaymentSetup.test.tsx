import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SellerPaymentSetup from "./SellerPaymentSetup";
import { getSellerPaymentSetup, refreshSellerPaymentSetup, startSellerPaymentSetup, SellerPaymentSetup as Setup } from "../api/commerceApi";

jest.mock("../api/commerceApi", () => ({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}),
    getSellerPaymentSetup: jest.fn(), refreshSellerPaymentSetup: jest.fn(), startSellerPaymentSetup: jest.fn(),
    commerceError: (error: Error) => error.message,
}));
const base: Setup = { enabled: true, canOnboard: true, mode: "test", state: "not_started", accountLinked: false, paymentsEnabled: false, lastCheckedAt: null };
function view(path = "/seller-setup") { return render(<MemoryRouter initialEntries={[path]}><SellerPaymentSetup /></MemoryRouter>); }
beforeEach(() => { jest.resetAllMocks(); (getSellerPaymentSetup as jest.Mock).mockResolvedValue(base); });

test("disabled or unrelated sellers do not see onboarding controls", async () => {
    (getSellerPaymentSetup as jest.Mock).mockResolvedValue({ ...base, canOnboard: false });
    view();
    await waitFor(() => expect(getSellerPaymentSetup).toHaveBeenCalled());
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(startSellerPaymentSetup).not.toHaveBeenCalled();
});

test("sandbox setup is explicit and returning is not proof of readiness", async () => {
    (getSellerPaymentSetup as jest.Mock).mockResolvedValue({ ...base, state: "pending", accountLinked: true });
    (refreshSellerPaymentSetup as jest.Mock).mockResolvedValue({ ...base, state: "pending", accountLinked: true });
    view("/seller-setup?stripe=returned");
    expect(await screen.findByText(/Returning alone does not confirm/)).toBeInTheDocument();
    expect(await screen.findByText(/Stripe still needs information/)).toBeInTheDocument();
    expect(refreshSellerPaymentSetup).toHaveBeenCalledTimes(1);
    expect(startSellerPaymentSetup).not.toHaveBeenCalled();
    expect(screen.getByText(/Real payments remain off/)).toBeInTheDocument();
});

test("forged return without a bound account does not create or verify an account", async () => {
    view("/seller-setup?stripe=returned&accountId=acct_other&state=ready");
    expect(await screen.findByRole("button", { name: "Connect Stripe sandbox" })).toBeInTheDocument();
    expect(refreshSellerPaymentSetup).not.toHaveBeenCalled();
    expect(startSellerPaymentSetup).not.toHaveBeenCalled();
});

test("an expired link requires a deliberate request and preserves account intent", async () => {
    (getSellerPaymentSetup as jest.Mock).mockResolvedValue({ ...base, state: "pending", accountLinked: true });
    (startSellerPaymentSetup as jest.Mock).mockRejectedValue(new Error("Wait 30 seconds before requesting another single-use onboarding link"));
    view("/seller-setup?stripe=refresh");
    expect(await screen.findByText(/expired or was already used/)).toBeInTheDocument();
    expect(startSellerPaymentSetup).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Continue Stripe sandbox setup" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Wait 30 seconds");
    expect(startSellerPaymentSetup).toHaveBeenCalledTimes(1);
});

test("owner review never offers a replacement account", async () => {
    (getSellerPaymentSetup as jest.Mock).mockResolvedValue({ ...base, state: "review" });
    view();
    expect(await screen.findByText(/replacement account will not be created/)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("verified sandbox readiness never claims live checkout is enabled", async () => {
    (getSellerPaymentSetup as jest.Mock).mockResolvedValue({ ...base, state: "ready", accountLinked: true });
    (refreshSellerPaymentSetup as jest.Mock).mockResolvedValue({ ...base, state: "restricted", accountLinked: true });
    view();
    expect(await screen.findByText(/Marketplace checkout is not enabled yet/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Connect Stripe/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Check Stripe status" }));
    expect(await screen.findByText(/needs attention in Stripe/)).toBeInTheDocument();
});

test("unexpected provider URL is rejected before navigation", async () => {
    (startSellerPaymentSetup as jest.Mock).mockResolvedValue({ mode: "test", url: "https://connect.stripe.com.evil.example/setup" });
    view();
    fireEvent.click(await screen.findByRole("button", { name: "Connect Stripe sandbox" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Unexpected Stripe onboarding destination");
});

test("a ready enabled seller is told only simulated storefront checkout is available",async()=>{
    (getSellerPaymentSetup as jest.Mock).mockResolvedValue({...base,state:"ready",accountLinked:true,paymentsEnabled:true});
    view();
    expect(await screen.findByText(/Buyers can use simulated checkout/)).toBeInTheDocument();
    expect(screen.getByText(/Real payments remain off/)).toBeInTheDocument();
});

test("live onboarding requires deliberate consent and never offers test bank instructions", async()=>{
    (getSellerPaymentSetup as jest.Mock).mockResolvedValue({...base,mode:"live"});
    (startSellerPaymentSetup as jest.Mock).mockRejectedValue(new Error("Synthetic unavailable"));
    view();
    const button=await screen.findByRole("button",{name:"Connect live Stripe account"});
    expect(button).toBeDisabled();
    expect(screen.queryByText(/Use test account/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox"));
    expect(button).toBeEnabled();fireEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent("Synthetic unavailable");
    expect(startSellerPaymentSetup).toHaveBeenCalledWith("live");
});

test("live verification does not claim checkout enabled during the collection pause",async()=>{
    (getSellerPaymentSetup as jest.Mock).mockResolvedValue({...base,mode:"live",state:"ready",accountLinked:true});
    view();
    expect(await screen.findByText(/New buyer payments remain off/)).toBeInTheDocument();
    expect(screen.queryByText(/Real payments remain off/)).not.toBeInTheDocument();
});
