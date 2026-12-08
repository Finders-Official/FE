import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { TabBar } from "./TabBar";

const { requireAuthMock, requireAuthNavigateMock } = vi.hoisted(() => ({
  requireAuthMock: vi.fn(),
  requireAuthNavigateMock: vi.fn(),
}));

// 비로그인 상태
vi.mock("@/store/useAuth.store", () => ({
  useAuthStore: (selector: (s: { user: null }) => unknown) =>
    selector({ user: null }),
}));

vi.mock("@/hooks/mainPage/useRequireAuth", () => ({
  useRequireAuth: () => ({
    requireAuth: requireAuthMock,
    requireAuthNavigate: requireAuthNavigateMock,
  }),
}));

function renderTabBar() {
  return render(
    <MemoryRouter initialEntries={["/mainpage"]}>
      <TabBar />
    </MemoryRouter>,
  );
}

describe("TabBar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("탭을 누르면 탭 이름을 가입 유도 트리거로 넘긴다", async () => {
    const user = userEvent.setup();
    renderTabBar();

    await user.click(screen.getByRole("button", { name: "사진수다" }));

    expect(requireAuthNavigateMock).toHaveBeenCalledWith(
      "/photoFeed",
      undefined,
      {
        trigger_section: "bottom_navigation",
        trigger_element: "nav_tab",
        trigger_content_name: "사진수다",
      },
    );
  });

  it("비로그인으로 AI 사진복원을 누르면 탭 이름을 가입 유도 트리거로 넘긴다", async () => {
    const user = userEvent.setup();
    renderTabBar();

    await user.click(screen.getByRole("button", { name: "AI 사진복원" }));

    expect(requireAuthMock).toHaveBeenCalledWith(expect.any(Function), {
      trigger_section: "bottom_navigation",
      trigger_element: "nav_tab",
      trigger_content_name: "AI 사진복원",
    });
  });
});
