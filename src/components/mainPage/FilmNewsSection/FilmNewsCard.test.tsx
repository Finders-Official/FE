import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FilmNewsCard from "./FilmNewsCard";

const { requireAuthNavigateMock } = vi.hoisted(() => ({
  requireAuthNavigateMock: vi.fn(),
}));

vi.mock("@/hooks/mainPage/useRequireAuth", () => ({
  useRequireAuth: () => ({ requireAuthNavigate: requireAuthNavigateMock }),
}));

describe("FilmNewsCard", () => {
  it("카드를 누르면 소식 ID를 가입 유도 트리거로 넘긴다", async () => {
    const user = userEvent.setup();
    render(
      <FilmNewsCard
        news={{ id: 2, thumbnail: "/thumb.png", link: "/film-camera-guide/2" }}
      />,
    );

    await user.click(screen.getByRole("img", { name: "필름 소식 썸네일" }));

    expect(requireAuthNavigateMock).toHaveBeenCalledWith(
      "/film-camera-guide/2",
      undefined,
      {
        trigger_section: "film_news",
        trigger_element: "content_card",
        trigger_content_id: "2",
      },
    );
  });
});
