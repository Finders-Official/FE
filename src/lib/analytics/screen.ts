import { FirebaseAnalytics } from "@capacitor-firebase/analytics";
import { Capacitor } from "@capacitor/core";

// GA4 체류시간을 굵직한 메뉴 단위로 보기 위한 화면 이름
export type ScreenName =
  | "home"
  | "photo_lab"
  | "photo_feed"
  | "post_write"
  | "photo_manage"
  | "photo_restoration"
  | "film_camera_guide"
  | "my_page"
  | "auth";

// 위에서부터 처음 맞는 규칙을 쓴다 (글 작성은 사진수다보다 먼저)
const SCREEN_RULES: ReadonlyArray<readonly [RegExp, ScreenName]> = [
  [/^\/mainpage$/, "home"],
  [/^\/photolab(\/|$)/, "photo_lab"],
  [/^\/photofeed\/(post\/new|lab\/)/, "post_write"],
  [/^\/photofeed(\/|$)/, "photo_feed"],
  [/^\/(photomanage|development-history)(\/|$)/, "photo_manage"],
  [/^\/restore\//, "photo_restoration"],
  [/^\/film-camera-guide(\/|$)/, "film_camera_guide"],
  [/^\/mypage(\/|$)/, "my_page"],
  [/^\/auth\//, "auth"],
];

// 라우터가 대소문자와 끝의 슬래시를 구분하지 않으므로 맞춘다
function normalize(pathname: string): string {
  return pathname.toLowerCase().replace(/(.)\/+$/, "$1");
}

export function getScreenName(pathname: string): ScreenName | null {
  const path = normalize(pathname);
  return SCREEN_RULES.find(([pattern]) => pattern.test(path))?.[1] ?? null;
}

let lastScreen: ScreenName | null = null;

// 메뉴가 바뀔 때만 screen_view를 남긴다. 웹은 아직 GA4를 연결하지 않았다.
export function trackScreenView(pathname: string, isSignedIn: boolean): void {
  if (!Capacitor.isNativePlatform()) return;

  // 로그인 상태로 앱을 켜면 /auth/login을 거쳐 홈으로 가므로 그때는 기록하지 않는다
  if (isSignedIn && normalize(pathname) === "/auth/login") return;

  const screenName = getScreenName(pathname);
  if (!screenName || screenName === lastScreen) return;

  lastScreen = screenName;
  FirebaseAnalytics.setCurrentScreen({ screenName }).catch((e: unknown) => {
    console.error("screen_view 기록에 실패했습니다.", e);
  });
}
