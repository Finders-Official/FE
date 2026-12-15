import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router";
import type { ReactNode } from "react";
import { LoginPage } from "./LoginPage";

const { trackMock } = vi.hoisted(() => ({ trackMock: vi.fn() }));

vi.mock("@/lib/analytics", () => ({ track: trackMock }));
vi.mock("@/utils/tokenStorage", () => ({
  tokenStorage: { getAccessToken: vi.fn().mockResolvedValue(null) },
}));
vi.mock("@/hooks/auth/login", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/hooks/auth/login")>()),
  useAppleLogin: () => ({ login: vi.fn(), isPending: false }),
  // 스플래시가 끝나 로그인 버튼이 보이는 상태
  useLoginIntroUi: () => ({
    mode: "normal",
    isSplash: false,
    shouldAnimate: false,
    headerKey: "login-header",
    footerKey: "login-footer",
    headerAnim: "",
    taglineAnim: "",
    footerAnim: "",
  }),
}));
vi.mock("capacitor3-kakao-login", () => ({ Capacitor3KakaoLogin: {} }));
vi.mock("@capacitor/splash-screen", () => ({
  SplashScreen: { hide: vi.fn().mockResolvedValue(undefined) },
}));

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/auth/login"]}>{children}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe("LoginPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("'로그인 없이 둘러보기'를 누르면 guest_browse_clicked를 기록한다", async () => {
    const user = userEvent.setup();
    render(<LoginPage />, { wrapper });

    await user.click(
      await screen.findByRole("link", { name: "로그인 없이 둘러보기" }),
    );

    expect(trackMock).toHaveBeenCalledOnce();
    expect(trackMock).toHaveBeenCalledWith("guest_browse_clicked");
  });
});
