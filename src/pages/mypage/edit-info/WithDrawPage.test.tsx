import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WithDrawPage } from "./WithDrawPage";

const { navigateMock, clearUserMock, mutationOptions } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  clearUserMock: vi.fn(),
  mutationOptions: { current: null as null | { onSuccess?: () => void } },
}));

vi.mock("react-router", () => ({ useNavigate: () => navigateMock }));
vi.mock("@/utils/tokenStorage", () => ({ tokenStorage: { clear: vi.fn() } }));
vi.mock("@/hooks/member", () => ({
  useWithDrawMe: (options: { onSuccess?: () => void }) => {
    mutationOptions.current = options;
    return { mutate: vi.fn(), isPending: false };
  },
}));
vi.mock("@/store/useAuth.store", () => ({
  useAuthStore: (selector: (s: { clearUser: () => void }) => unknown) =>
    selector({ clearUser: clearUserMock }),
}));

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <WithDrawPage />
    </QueryClientProvider>,
  );
}

describe("WithDrawPage", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("탈퇴하면 로그인 화면으로 보낸 뒤 사용자 정보를 지운다", () => {
    renderPage();

    mutationOptions.current?.onSuccess?.();

    expect(navigateMock).toHaveBeenCalledWith("/auth/login", { replace: true });
    expect(clearUserMock).not.toHaveBeenCalled();

    vi.advanceTimersByTime(100);

    expect(clearUserMock).toHaveBeenCalledOnce();
  });
});
