import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import type { ReactNode } from "react";
import { useLoginModalStore } from "@/store/useLoginModal.store";
import { useRequireAuth } from "./useRequireAuth";

type User = { memberId: string; nickname: string };

const { trackMock, authState } = vi.hoisted(() => ({
  trackMock: vi.fn(),
  authState: { user: null as User | null },
}));
vi.mock("@/lib/analytics", () => ({ track: trackMock }));
vi.mock("@/store/useAuth.store", () => ({
  useAuthStore: (selector: (s: typeof authState) => unknown) =>
    selector(authState),
}));

const TRIGGER = {
  trigger_section: "film_news",
  trigger_element: "content_card",
  trigger_content_id: "2",
} as const;

function wrapper({ children }: { children: ReactNode }) {
  return <MemoryRouter>{children}</MemoryRouter>;
}

describe("useRequireAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.user = null;
    useLoginModalStore.setState({ isOpen: false, onConfirm: null });
  });

  it("비로그인이면 콜백 대신 로그인 모달을 열고 트리거 정보를 기록한다", () => {
    const callback = vi.fn();
    const { result } = renderHook(() => useRequireAuth(), { wrapper });

    act(() => result.current.requireAuth(callback, TRIGGER));

    expect(callback).not.toHaveBeenCalled();
    expect(useLoginModalStore.getState().isOpen).toBe(true);
    expect(trackMock).toHaveBeenCalledWith("signup_prompt_viewed", TRIGGER);
  });

  it("requireAuthNavigate도 비로그인이면 트리거 정보를 기록한다", () => {
    const { result } = renderHook(() => useRequireAuth(), { wrapper });

    act(() =>
      result.current.requireAuthNavigate(
        "/film-camera-guide/2",
        undefined,
        TRIGGER,
      ),
    );

    expect(trackMock).toHaveBeenCalledWith("signup_prompt_viewed", TRIGGER);
  });

  it("로그인 상태면 콜백을 실행하고 모달을 열지 않는다", () => {
    authState.user = { memberId: "9000000000000000001", nickname: "파인더" };
    const callback = vi.fn();
    const { result } = renderHook(() => useRequireAuth(), { wrapper });

    act(() => result.current.requireAuth(callback, TRIGGER));

    expect(callback).toHaveBeenCalledOnce();
    expect(useLoginModalStore.getState().isOpen).toBe(false);
    expect(trackMock).not.toHaveBeenCalled();
  });
});
