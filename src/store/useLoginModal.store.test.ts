import { beforeEach, describe, expect, it, vi } from "vitest";
import { useLoginModalStore } from "./useLoginModal.store";

const { trackMock } = vi.hoisted(() => ({ trackMock: vi.fn() }));
vi.mock("@/lib/analytics", () => ({ track: trackMock }));

const TRIGGER = {
  trigger_section: "popular_shop",
  trigger_element: "content_card",
  trigger_content_id: "0QG2K3BR277D5",
  trigger_content_name: "가로다랩",
} as const;

describe("useLoginModalStore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useLoginModalStore.setState({ isOpen: false, onConfirm: null });
  });

  it("모달을 열면 트리거 정보와 함께 signup_prompt_viewed를 기록한다", () => {
    useLoginModalStore.getState().openLoginModal(undefined, TRIGGER);

    expect(useLoginModalStore.getState().isOpen).toBe(true);
    expect(trackMock).toHaveBeenCalledWith("signup_prompt_viewed", TRIGGER);
  });

  it("트리거 정보 없이 열면 모달만 열고 기록하지 않는다", () => {
    useLoginModalStore.getState().openLoginModal();

    expect(useLoginModalStore.getState().isOpen).toBe(true);
    expect(trackMock).not.toHaveBeenCalled();
  });

  it("모달을 띄운 위치를 열려 있는 동안 보관하고 닫으면 비운다", () => {
    useLoginModalStore.getState().openLoginModal(undefined, TRIGGER);
    expect(useLoginModalStore.getState().trigger).toEqual(TRIGGER);

    useLoginModalStore.getState().closeLoginModal();
    expect(useLoginModalStore.getState().trigger).toBeNull();
  });

  it("이미 열려 있으면 다시 기록하지 않는다", () => {
    useLoginModalStore.getState().openLoginModal(undefined, TRIGGER);
    useLoginModalStore.getState().openLoginModal(undefined, TRIGGER);

    expect(trackMock).toHaveBeenCalledOnce();
  });

  it("닫았다가 다시 열면 다시 기록한다", () => {
    useLoginModalStore.getState().openLoginModal(undefined, TRIGGER);
    useLoginModalStore.getState().closeLoginModal();
    useLoginModalStore.getState().openLoginModal(undefined, TRIGGER);

    expect(trackMock).toHaveBeenCalledTimes(2);
  });
});
