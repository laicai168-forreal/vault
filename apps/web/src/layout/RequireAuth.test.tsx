import { render, screen } from "@testing-library/react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import RequireAuth from "./RequireAuth";

function LoginDestination() {
    const location = useLocation();
    return <div>Sign in to continue to {location.state?.returnTo}</div>;
}

function renderProtected(signedIn: boolean, path: string, onMount: () => void) {
    const store = configureStore({ reducer: { auth: () => ({ isAuthenticated: signedIn }) } });
    function ProtectedContent() {
        onMount();
        return <div>Protected content</div>;
    }
    return render(
        <Provider store={store}>
            <MemoryRouter initialEntries={[path]}>
                <Routes>
                    <Route path="/login" element={<LoginDestination />} />
                    <Route path="*" element={<RequireAuth><ProtectedContent /></RequireAuth>} />
                </Routes>
            </MemoryRouter>
        </Provider>
    );
}

test.each(["/cars?brand=mini-gt", "/showroom/create"])(
    "signed-out %s redirects without mounting a screen that makes protected requests",
    (path) => {
        const onMount = jest.fn();
        renderProtected(false, path, onMount);
        expect(screen.getByText(`Sign in to continue to ${path}`)).toBeInTheDocument();
        expect(onMount).not.toHaveBeenCalled();
    }
);

test("a signed-in user can open the protected screen", () => {
    const onMount = jest.fn();
    renderProtected(true, "/cars", onMount);
    expect(screen.getByText("Protected content")).toBeInTheDocument();
    expect(onMount).toHaveBeenCalled();
});
