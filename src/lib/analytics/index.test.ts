import { beforeEach, describe, expect, it, vi } from "vitest";

let analytics: typeof import("./index");

function fakeProvider() {
  return { track: vi.fn(), identify: vi.fn(), reset: vi.fn() };
}

describe("analytics", () => {
  beforeEach(async () => {
    // provider 목록이 모듈 상태라 테스트마다 새 모듈을 받는다
    vi.resetModules();
    analytics = await import("./index");
  });

  it("등록된 provider가 없으면 아무 일도 하지 않는다", () => {
    expect(() => {
      analytics.track("guest_browse_clicked");
      analytics.identify("9000000000000000001");
      analytics.reset();
    }).not.toThrow();
  });

  it("이벤트명과 속성을 등록된 모든 provider에 전달한다", () => {
    const a = fakeProvider();
    const b = fakeProvider();
    analytics.addProvider(a);
    analytics.addProvider(b);

    analytics.track("signup_prompt_viewed", {
      trigger_section: "popular_shop",
      trigger_element: "content_card",
      trigger_content_id: "812345678901234567",
      trigger_content_name: "파인더스 현상소",
    });

    const expected = [
      "signup_prompt_viewed",
      {
        trigger_section: "popular_shop",
        trigger_element: "content_card",
        trigger_content_id: "812345678901234567",
        trigger_content_name: "파인더스 현상소",
      },
    ];
    expect(a.track).toHaveBeenCalledWith(...expected);
    expect(b.track).toHaveBeenCalledWith(...expected);
  });

  it("속성이 없는 이벤트는 이벤트명만 전달한다", () => {
    const provider = fakeProvider();
    analytics.addProvider(provider);

    analytics.track("app_first_open");

    expect(provider.track).toHaveBeenCalledWith("app_first_open", undefined);
  });

  it("한 provider가 실패해도 호출부로 던지지 않고 나머지 provider는 받는다", () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = fakeProvider();
    broken.track.mockImplementation(() => {
      throw new Error("sdk down");
    });
    const healthy = fakeProvider();
    analytics.addProvider(broken);
    analytics.addProvider(healthy);

    expect(() => analytics.track("guest_browse_clicked")).not.toThrow();

    expect(healthy.track).toHaveBeenCalledWith(
      "guest_browse_clicked",
      undefined,
    );
    errorSpy.mockRestore();
  });

  it("identify는 사용자 ID를 모든 provider에 전달한다", () => {
    const a = fakeProvider();
    const b = fakeProvider();
    analytics.addProvider(a);
    analytics.addProvider(b);

    analytics.identify("9000000000000000001");

    expect(a.identify).toHaveBeenCalledWith("9000000000000000001");
    expect(b.identify).toHaveBeenCalledWith("9000000000000000001");
  });

  it("reset은 모든 provider의 식별 정보를 초기화한다", () => {
    const a = fakeProvider();
    const b = fakeProvider();
    analytics.addProvider(a);
    analytics.addProvider(b);

    analytics.reset();

    expect(a.reset).toHaveBeenCalledOnce();
    expect(b.reset).toHaveBeenCalledOnce();
  });

  it("명세에 없는 이벤트명·속성값은 타입에서 막는다", () => {
    // @ts-expect-error 명세에 없는 이벤트명
    analytics.track("unknown_event");
    // @ts-expect-error 속성이 있는 이벤트는 속성을 생략할 수 없다
    analytics.track("signup_prompt_viewed");
    // @ts-expect-error 명세에 없는 trigger_section 값
    analytics.track("signup_prompt_viewed", { trigger_section: "my_page" });
  });
});
