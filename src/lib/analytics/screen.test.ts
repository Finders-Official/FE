import { beforeEach, describe, expect, it, vi } from "vitest";

const { capacitorMock, firebaseMock } = vi.hoisted(() => ({
  capacitorMock: { isNativePlatform: vi.fn() },
  firebaseMock: { setCurrentScreen: vi.fn() },
}));

vi.mock("@capacitor/core", () => ({ Capacitor: capacitorMock }));
vi.mock("@capacitor-firebase/analytics", () => ({
  FirebaseAnalytics: firebaseMock,
}));

// 직전에 보낸 화면을 모듈이 기억하므로 테스트마다 새 모듈을 받는다
async function load() {
  return import("./screen");
}

describe("getScreenName", () => {
  it.each([
    ["/mainpage", "home"],
    ["/photolab", "photo_lab"],
    ["/photolab/search", "photo_lab"],
    ["/photolab/123", "photo_lab"],
    ["/photoFeed", "photo_feed"],
    ["/photoFeed/search", "photo_feed"],
    ["/photoFeed/post/123", "photo_feed"],
    ["/photoFeed/post/new", "post_write"],
    ["/photoFeed/lab/find", "post_write"],
    ["/photoFeed/lab/review", "post_write"],
    ["/photoManage/main", "photo_manage"],
    ["/photoManage/print-request", "photo_manage"],
    ["/development-history", "photo_manage"],
    ["/restore/editor", "photo_restoration"],
    ["/film-camera-guide", "film_camera_guide"],
    ["/film-camera-guide/3", "film_camera_guide"],
    ["/mypage", "my_page"],
    ["/mypage/credit/payment", "my_page"],
    ["/auth/login", "auth"],
    ["/auth/onboarding", "auth"],
  ])("%s → %s", async (pathname, screenName) => {
    const { getScreenName } = await load();
    expect(getScreenName(pathname)).toBe(screenName);
  });

  it("대소문자와 끝의 슬래시는 구분하지 않는다", async () => {
    const { getScreenName } = await load();
    expect(getScreenName("/PhotoFeed/Post/New/")).toBe("post_write");
  });

  it.each(["/", "/demo-day", "/photolabs", "/unknown"])(
    "메뉴에 속하지 않는 경로(%s)는 null",
    async (pathname) => {
      const { getScreenName } = await load();
      expect(getScreenName(pathname)).toBeNull();
    },
  );
});

describe("trackScreenView", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    capacitorMock.isNativePlatform.mockReturnValue(true);
    firebaseMock.setCurrentScreen.mockResolvedValue(undefined);
  });

  it("메뉴 이름으로 화면을 기록한다", async () => {
    const { trackScreenView } = await load();

    trackScreenView("/photolab/123");

    expect(firebaseMock.setCurrentScreen).toHaveBeenCalledExactlyOnceWith({
      screenName: "photo_lab",
    });
  });

  it("같은 메뉴 안에서 이동하면 다시 기록하지 않는다", async () => {
    const { trackScreenView } = await load();

    trackScreenView("/photolab");
    trackScreenView("/photolab/123");

    expect(firebaseMock.setCurrentScreen).toHaveBeenCalledOnce();
  });

  it("다른 메뉴로 갔다가 돌아오면 다시 기록한다", async () => {
    const { trackScreenView } = await load();

    trackScreenView("/photolab");
    trackScreenView("/mainpage");
    trackScreenView("/photolab");

    expect(firebaseMock.setCurrentScreen).toHaveBeenCalledTimes(3);
  });

  it("메뉴에 속하지 않는 경로는 기록하지 않는다", async () => {
    const { trackScreenView } = await load();

    trackScreenView("/demo-day");

    expect(firebaseMock.setCurrentScreen).not.toHaveBeenCalled();
  });

  it("웹에서는 기록하지 않는다", async () => {
    capacitorMock.isNativePlatform.mockReturnValue(false);
    const { trackScreenView } = await load();

    trackScreenView("/mainpage");

    expect(firebaseMock.setCurrentScreen).not.toHaveBeenCalled();
  });

  it("기록에 실패해도 예외를 던지지 않는다", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    firebaseMock.setCurrentScreen.mockRejectedValue(new Error("native"));
    const { trackScreenView } = await load();

    expect(() => trackScreenView("/mainpage")).not.toThrow();
    await vi.waitFor(() => expect(console.error).toHaveBeenCalled());
  });
});
