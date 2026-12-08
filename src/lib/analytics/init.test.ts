import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createAmplitudeProviderMock, provider, trackFirstOpenMock } =
  vi.hoisted(() => ({
    trackFirstOpenMock: vi.fn(),
    createAmplitudeProviderMock: vi.fn(),
    provider: { track: vi.fn(), identify: vi.fn(), reset: vi.fn() },
  }));

vi.mock("./amplitude", () => ({
  createAmplitudeProvider: createAmplitudeProviderMock,
}));
vi.mock("./firstOpen", () => ({ trackFirstOpen: trackFirstOpenMock }));

const MEMBER = { memberId: "9000000000000000001", nickname: "파인더" };

// Node 내장 localStorage(플래그 없으면 undefined)가 jsdom 것을 가리는 환경이 있어 직접 둔다
function createMemoryStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  };
}

// provider 목록과 스토어가 모듈 상태라 테스트마다 새 모듈을 받는다
async function load() {
  const [{ initAnalytics }, { useAuthStore }] = await Promise.all([
    import("./init"),
    import("@/store/useAuth.store"),
  ]);
  return { initAnalytics, useAuthStore };
}

describe("initAnalytics", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.stubGlobal("localStorage", createMemoryStorage());
    createAmplitudeProviderMock.mockReturnValue(provider);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("Amplitude 키가 없으면 Amplitude를 초기화하지 않는다", async () => {
    vi.stubEnv("VITE_PUBLIC_AMPLITUDE_API_KEY", "");
    const { initAnalytics } = await load();

    initAnalytics();

    expect(createAmplitudeProviderMock).not.toHaveBeenCalled();
  });

  it("키가 있으면 저장된 로그인 사용자의 ID와 함께 초기화한다", async () => {
    vi.stubEnv("VITE_PUBLIC_AMPLITUDE_API_KEY", "api-key");
    localStorage.setItem(
      "finders-auth",
      JSON.stringify({ state: { user: MEMBER }, version: 1 }),
    );
    const { initAnalytics } = await load();

    initAnalytics();

    expect(createAmplitudeProviderMock).toHaveBeenCalledWith(
      "api-key",
      MEMBER.memberId,
    );
  });

  it("비로그인 상태면 사용자 ID 없이 초기화한다", async () => {
    vi.stubEnv("VITE_PUBLIC_AMPLITUDE_API_KEY", "api-key");
    const { initAnalytics } = await load();

    initAnalytics();

    expect(createAmplitudeProviderMock).toHaveBeenCalledWith(
      "api-key",
      undefined,
    );
  });

  it("앱 시작 시 최초 실행 여부를 확인한다", async () => {
    const { initAnalytics } = await load();

    initAnalytics();

    expect(trackFirstOpenMock).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("이미 로그인된 상태로 시작하면 기존 설치로 알린다", async () => {
    localStorage.setItem(
      "finders-auth",
      JSON.stringify({ state: { user: MEMBER }, version: 1 }),
    );
    const { initAnalytics } = await load();

    initAnalytics();

    expect(trackFirstOpenMock).toHaveBeenCalledExactlyOnceWith(true);
  });

  it("로그인하면 사용자를 식별한다", async () => {
    vi.stubEnv("VITE_PUBLIC_AMPLITUDE_API_KEY", "api-key");
    const { initAnalytics, useAuthStore } = await load();
    initAnalytics();

    useAuthStore.getState().setUser(MEMBER);

    expect(provider.identify).toHaveBeenCalledWith(MEMBER.memberId);
  });

  it("로그인하면 보관 중이던 가입 유도 정보를 지운다", async () => {
    sessionStorage.setItem(
      "finders:pendingSignupPrompt",
      JSON.stringify({ trigger_section: "film_news" }),
    );
    const { initAnalytics, useAuthStore } = await load();
    initAnalytics();

    useAuthStore.getState().setUser(MEMBER);

    expect(sessionStorage.getItem("finders:pendingSignupPrompt")).toBeNull();
  });

  it("로그아웃하면 식별 정보를 초기화한다", async () => {
    vi.stubEnv("VITE_PUBLIC_AMPLITUDE_API_KEY", "api-key");
    const { initAnalytics, useAuthStore } = await load();
    initAnalytics();
    useAuthStore.getState().setUser(MEMBER);

    useAuthStore.getState().clearUser();

    expect(provider.reset).toHaveBeenCalledOnce();
  });

  it("사용자 ID가 그대로면 다시 식별하지 않는다", async () => {
    vi.stubEnv("VITE_PUBLIC_AMPLITUDE_API_KEY", "api-key");
    const { initAnalytics, useAuthStore } = await load();
    initAnalytics();
    useAuthStore.getState().setUser(MEMBER);

    useAuthStore.getState().setNickname("새 닉네임");

    expect(provider.identify).toHaveBeenCalledOnce();
    expect(provider.reset).not.toHaveBeenCalled();
  });
});
