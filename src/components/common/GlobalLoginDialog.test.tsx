import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import {
  consumePendingSignupPrompt,
  savePendingSignupPrompt,
} from "@/lib/analytics/pendingSignupPrompt";
import { useLoginModalStore } from "@/store/useLoginModal.store";
import GlobalLoginDialog from "./GlobalLoginDialog";

vi.mock("@/lib/analytics", () => ({ track: vi.fn() }));

function renderDialog() {
  render(
    <MemoryRouter>
      <GlobalLoginDialog />
    </MemoryRouter>,
  );
}

describe("GlobalLoginDialog", () => {
  beforeEach(() => {
    sessionStorage.clear();
    useLoginModalStore.getState().closeLoginModal();
  });

  it("'로그인하기'를 누르면 이 모달을 띄운 위치를 가입 완료 시점까지 보관한다", async () => {
    const user = userEvent.setup();
    renderDialog();
    act(() =>
      useLoginModalStore.getState().openLoginModal(undefined, {
        trigger_section: "photo_feed",
        trigger_element: "like_button",
        trigger_content_id: "0QG2K3BR277D5",
      }),
    );

    await user.click(await screen.findByRole("button", { name: "로그인하기" }));

    expect(consumePendingSignupPrompt()).toEqual({
      trigger_section: "photo_feed",
      trigger_element: "like_button",
    });
  });

  it("위치 정보 없이 뜬 모달에서 '로그인하기'를 누르면 이전에 보관한 값을 지운다", async () => {
    const user = userEvent.setup();
    savePendingSignupPrompt({ trigger_section: "film_news" });
    renderDialog();
    act(() => useLoginModalStore.getState().openLoginModal());

    await user.click(await screen.findByRole("button", { name: "로그인하기" }));

    expect(consumePendingSignupPrompt()).toBeNull();
  });
});
