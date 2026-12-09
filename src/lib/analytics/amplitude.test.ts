import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAmplitudeProvider } from "./amplitude";

const { amplitudeMock, capacitorMock, getInfoMock } = vi.hoisted(() => ({
  amplitudeMock: {
    init: vi.fn(),
    track: vi.fn(),
    setUserId: vi.fn(),
    reset: vi.fn(),
  },
  capacitorMock: {
    getPlatform: vi.fn(),
    isNativePlatform: vi.fn(),
  },
  getInfoMock: vi.fn(),
}));

vi.mock("@amplitude/analytics-browser", () => amplitudeMock);
vi.mock("@capacitor/core", () => ({ Capacitor: capacitorMock }));
vi.mock("@capacitor/app", () => ({ App: { getInfo: getInfoMock } }));

function asWeb() {
  capacitorMock.getPlatform.mockReturnValue("web");
  capacitorMock.isNativePlatform.mockReturnValue(false);
}

function asNative(platform: "android" | "ios") {
  capacitorMock.getPlatform.mockReturnValue(platform);
  capacitorMock.isNativePlatform.mockReturnValue(true);
  getInfoMock.mockResolvedValue({ version: "1.2.3" });
}

describe("createAmplitudeProvider", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    delete window.CapacitorWebFetch;
  });

  it("웹에서는 생성 즉시 API 키와 사용자 ID로 초기화한다", () => {
    asWeb();

    createAmplitudeProvider("api-key", "9000000000000000001");

    expect(amplitudeMock.init).toHaveBeenCalledWith(
      "api-key",
      "9000000000000000001",
      expect.objectContaining({ appVersion: undefined }),
    );
  });

  it("쿠키 대신 localStorage에 식별자를 두고, 자동 수집은 세션·유입만 켠다", () => {
    asWeb();

    createAmplitudeProvider("api-key");

    expect(amplitudeMock.init).toHaveBeenCalledWith(
      "api-key",
      undefined,
      expect.objectContaining({
        identityStorage: "localStorage",
        autocapture: {
          sessions: true,
          attribution: true,
          pageViews: false,
          formInteractions: false,
          fileDownloads: false,
          pageUrlEnrichment: false,
        },
        remoteConfig: { fetchRemoteConfig: false },
      }),
    );
  });

  it("IP 주소는 수집하지 않는다", () => {
    asWeb();

    createAmplitudeProvider("api-key");

    expect(amplitudeMock.init).toHaveBeenCalledWith(
      "api-key",
      undefined,
      expect.objectContaining({ trackingOptions: { ipAddress: false } }),
    );
  });

  it("네이티브 앱에서는 앱 버전을 조회한 뒤 초기화한다", async () => {
    asNative("android");

    createAmplitudeProvider("api-key");

    await vi.waitFor(() => expect(amplitudeMock.init).toHaveBeenCalled());
    expect(amplitudeMock.init).toHaveBeenCalledWith(
      "api-key",
      undefined,
      expect.objectContaining({ appVersion: "1.2.3" }),
    );
  });

  it("앱 버전 조회에 실패해도 초기화는 진행한다", async () => {
    asNative("ios");
    getInfoMock.mockRejectedValue(new Error("plugin not implemented"));

    createAmplitudeProvider("api-key");

    await vi.waitFor(() => expect(amplitudeMock.init).toHaveBeenCalled());
    expect(amplitudeMock.init).toHaveBeenCalledWith(
      "api-key",
      undefined,
      expect.objectContaining({ appVersion: undefined }),
    );
  });

  it("CapacitorHttp가 fetch를 패치한 환경에서는 WebView 원본 fetch로 전송한다", () => {
    asWeb();
    const webFetch = vi.fn().mockResolvedValue(new Response("{}"));
    window.CapacitorWebFetch = webFetch;

    createAmplitudeProvider("api-key");

    const options = amplitudeMock.init.mock.calls[0][2];
    const request = { method: "POST", body: new ArrayBuffer(8) };
    options.httpClient.send("https://api2.amplitude.com/2/httpapi", request);
    expect(webFetch).toHaveBeenCalledWith(
      "https://api2.amplitude.com/2/httpapi",
      request,
    );
  });

  it("fetch가 패치되지 않은 환경에서는 SDK 기본 전송을 그대로 쓴다", () => {
    asWeb();

    createAmplitudeProvider("api-key");

    expect(amplitudeMock.init.mock.calls[0][2].httpClient).toBeUndefined();
  });

  it("이벤트에 실행 플랫폼을 app_platform으로 붙여 전송한다", () => {
    asNative("ios");
    const provider = createAmplitudeProvider("api-key");

    provider.track("signup_prompt_viewed", { trigger_section: "film_news" });
    provider.track("guest_browse_clicked");

    expect(amplitudeMock.track).toHaveBeenCalledWith("signup_prompt_viewed", {
      trigger_section: "film_news",
      app_platform: "ios",
    });
    expect(amplitudeMock.track).toHaveBeenCalledWith("guest_browse_clicked", {
      app_platform: "ios",
    });
  });

  it("identify는 기기 ID를 새로 받은 뒤 사용자 ID를 설정해 비회원 기록과 잇지 않는다", () => {
    asWeb();
    const provider = createAmplitudeProvider("api-key");

    provider.identify("9000000000000000001");

    expect(amplitudeMock.reset).toHaveBeenCalledOnce();
    expect(amplitudeMock.setUserId).toHaveBeenCalledWith("9000000000000000001");
    expect(amplitudeMock.reset.mock.invocationCallOrder[0]).toBeLessThan(
      amplitudeMock.setUserId.mock.invocationCallOrder[0],
    );
  });

  it("reset은 식별 정보를 초기화한다", () => {
    asWeb();
    const provider = createAmplitudeProvider("api-key");

    provider.reset();

    expect(amplitudeMock.reset).toHaveBeenCalledOnce();
  });
});
