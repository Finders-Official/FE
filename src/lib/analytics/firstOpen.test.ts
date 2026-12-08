import { beforeEach, describe, expect, it, vi } from "vitest";
import { trackFirstOpen } from "./firstOpen";

const { trackMock, capacitorMock, preferencesMock } = vi.hoisted(() => ({
  trackMock: vi.fn(),
  capacitorMock: { isNativePlatform: vi.fn() },
  preferencesMock: { get: vi.fn(), set: vi.fn() },
}));

vi.mock("./index", () => ({ track: trackMock }));
vi.mock("@capacitor/core", () => ({ Capacitor: capacitorMock }));
vi.mock("@capacitor/preferences", () => ({ Preferences: preferencesMock }));

const FLAG = { key: "analytics.firstOpenTracked" };

describe("trackFirstOpen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    capacitorMock.isNativePlatform.mockReturnValue(true);
    preferencesMock.get.mockResolvedValue({ value: null });
    preferencesMock.set.mockResolvedValue(undefined);
  });

  it("설치 후 첫 실행이면 app_first_open을 기록하고 표시를 남긴다", async () => {
    await trackFirstOpen(false);

    expect(preferencesMock.get).toHaveBeenCalledWith(FLAG);
    expect(preferencesMock.set).toHaveBeenCalledWith({ ...FLAG, value: "1" });
    expect(trackMock).toHaveBeenCalledExactlyOnceWith("app_first_open");
  });

  it("이미 표시가 있으면 다시 기록하지 않는다", async () => {
    preferencesMock.get.mockResolvedValue({ value: "1" });

    await trackFirstOpen(false);

    expect(trackMock).not.toHaveBeenCalled();
    expect(preferencesMock.set).not.toHaveBeenCalled();
  });

  it("웹에서는 기록하지 않는다", async () => {
    capacitorMock.isNativePlatform.mockReturnValue(false);

    await trackFirstOpen(false);

    expect(trackMock).not.toHaveBeenCalled();
    expect(preferencesMock.get).not.toHaveBeenCalled();
  });

  it("이미 로그인된 기존 설치는 신규로 세지 않고 표시만 남긴다", async () => {
    await trackFirstOpen(true);

    expect(preferencesMock.set).toHaveBeenCalledWith({ ...FLAG, value: "1" });
    expect(trackMock).not.toHaveBeenCalled();
  });

  it("표시를 남기지 못하면 기록하지 않아 다음 실행에서 다시 시도한다", async () => {
    preferencesMock.set.mockRejectedValue(new Error("storage unavailable"));

    await expect(trackFirstOpen(false)).resolves.toBeUndefined();

    expect(trackMock).not.toHaveBeenCalled();
  });
});
