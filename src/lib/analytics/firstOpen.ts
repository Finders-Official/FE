import { Capacitor } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { track } from "./index";

// 앱을 삭제하면 함께 지워지는 네이티브 저장소에 둔다 (재설치하면 다시 기록된다)
const FIRST_OPEN_KEY = "analytics.firstOpenTracked";

// 설치 후 첫 실행에서 app_first_open을 1회 기록한다. 웹은 대상이 아니다.
// hasSignedInUser: 이 기능이 없던 버전에서 업데이트한 기존 사용자를 신규 설치로 세지 않기 위한 값
export async function trackFirstOpen(hasSignedInUser: boolean): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const { value } = await Preferences.get({ key: FIRST_OPEN_KEY });
    if (value) return;

    // 표시를 먼저 남긴다. 저장에 실패하면 중복 기록 대신 다음 실행에서 다시 시도한다.
    await Preferences.set({ key: FIRST_OPEN_KEY, value: "1" });
    if (!hasSignedInUser) track("app_first_open");
  } catch (e) {
    console.error("app_first_open 확인에 실패했습니다.", e);
  }
}
