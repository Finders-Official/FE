import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SectionHeader } from "./SectionHeader";

const { requireAuthNavigateMock } = vi.hoisted(() => ({
  requireAuthNavigateMock: vi.fn(),
}));

vi.mock("@/hooks/mainPage/useRequireAuth", () => ({
  useRequireAuth: () => ({ requireAuthNavigate: requireAuthNavigateMock }),
}));

describe("SectionHeader", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("더보기를 누르면 섹션 정보를 가입 유도 트리거로 넘긴다", async () => {
    const user = userEvent.setup();
    render(
      <SectionHeader
        title="이번주 인기있는 현상소"
        link="/photolab"
        triggerSection="popular_shop"
      />,
    );

    await user.click(screen.getByRole("button", { name: "더보기" }));

    expect(requireAuthNavigateMock).toHaveBeenCalledWith(
      "/photolab",
      undefined,
      { trigger_section: "popular_shop", trigger_element: "view_more" },
    );
  });
});
