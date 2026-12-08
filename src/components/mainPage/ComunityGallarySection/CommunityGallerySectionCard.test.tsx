import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { CommunityPost } from "@/apis/mainPage/mainPage.api";
import CommunityGallerySectionCard from "./CommunityGallerySectionCard";

const { requireAuthMock, requireAuthNavigateMock } = vi.hoisted(() => ({
  requireAuthMock: vi.fn(),
  requireAuthNavigateMock: vi.fn(),
}));

vi.mock("@/hooks/mainPage/useRequireAuth", () => ({
  useRequireAuth: () => ({
    requireAuth: requireAuthMock,
    requireAuthNavigate: requireAuthNavigateMock,
  }),
}));

const POST: CommunityPost = {
  postId: "0QG2K3BR277D5",
  image: { imageUrl: "/post.png", width: 100, height: 100 },
  title: "첫 롤 현상 후기",
  likeCount: 3,
  commentCount: 5,
  isLiked: false,
};

const CONTENT = {
  trigger_section: "photo_feed",
  trigger_content_id: "0QG2K3BR277D5",
  trigger_content_name: "첫 롤 현상 후기",
};

function wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={new QueryClient()}>
      {children}
    </QueryClientProvider>
  );
}

describe("CommunityGallerySectionCard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("카드를 누르면 게시글 정보를 가입 유도 트리거로 넘긴다", async () => {
    const user = userEvent.setup();
    render(<CommunityGallerySectionCard post={POST} />, { wrapper });

    await user.click(screen.getByRole("img", { name: "첫 롤 현상 후기" }));

    expect(requireAuthNavigateMock).toHaveBeenCalledWith(
      "/photoFeed/post/0QG2K3BR277D5",
      undefined,
      { ...CONTENT, trigger_element: "content_card" },
    );
  });

  it("좋아요 버튼은 like_button으로 구분해 넘긴다", async () => {
    const user = userEvent.setup();
    render(<CommunityGallerySectionCard post={POST} />, { wrapper });

    const [likeButton] = screen.getAllByRole("button");
    await user.click(likeButton);

    expect(requireAuthMock).toHaveBeenCalledWith(expect.any(Function), {
      ...CONTENT,
      trigger_element: "like_button",
    });
  });

  it("댓글 버튼은 comment_button으로 구분해 넘긴다", async () => {
    const user = userEvent.setup();
    render(<CommunityGallerySectionCard post={POST} />, { wrapper });

    const [, commentButton] = screen.getAllByRole("button");
    await user.click(commentButton);

    expect(requireAuthNavigateMock).toHaveBeenCalledWith(
      "/photoFeed/post/0QG2K3BR277D5",
      { state: { openCommentSheet: true } },
      { ...CONTENT, trigger_element: "comment_button" },
    );
  });
});
