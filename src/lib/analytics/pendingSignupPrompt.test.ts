import { beforeEach, describe, expect, it } from "vitest";
import {
  clearPendingSignupPrompt,
  consumePendingSignupPrompt,
  savePendingSignupPrompt,
} from "./pendingSignupPrompt";

describe("pendingSignupPrompt", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("보관한 값이 없으면 null을 돌려준다", () => {
    expect(consumePendingSignupPrompt()).toBeNull();
  });

  it("영역과 클릭 요소만 보관하고 콘텐츠 ID·이름은 버린다", () => {
    savePendingSignupPrompt({
      trigger_section: "popular_shop",
      trigger_element: "content_card",
      trigger_content_id: "0QG2K3BR277D5",
      trigger_content_name: "가로다랩",
    });

    expect(consumePendingSignupPrompt()).toEqual({
      trigger_section: "popular_shop",
      trigger_element: "content_card",
    });
  });

  it("한 번 꺼내면 비워진다", () => {
    savePendingSignupPrompt({ trigger_section: "film_news" });
    consumePendingSignupPrompt();

    expect(consumePendingSignupPrompt()).toBeNull();
  });

  it("지우면 꺼낼 값이 없다", () => {
    savePendingSignupPrompt({ trigger_section: "film_news" });

    clearPendingSignupPrompt();

    expect(consumePendingSignupPrompt()).toBeNull();
  });

  it("저장된 값이 깨져 있으면 null을 돌려준다", () => {
    sessionStorage.setItem("finders:pendingSignupPrompt", "{broken");

    expect(consumePendingSignupPrompt()).toBeNull();
  });
});
