import * as amplitude from "@amplitude/analytics-browser";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import type { AnalyticsProvider } from "./index";

declare global {
  interface Window {
    // CapacitorHttp가 fetch를 패치하기 전에 보관해 두는 WebView 원본 fetch
    CapacitorWebFetch?: typeof fetch;
  }
}

// CapacitorHttp가 패치한 fetch는 ArrayBuffer 본문을 {}로 보낸다(ionic-team/capacitor#8744).
// SDK는 2KB 이상 업로드를 gzip ArrayBuffer로 보내므로, 패치된 환경에서는 원본 fetch로 우회한다.
function createHttpClient(): amplitude.Types.BrowserOptions["httpClient"] {
  const webFetch = window.CapacitorWebFetch;
  if (!webFetch) return undefined;
  return { send: (url, options) => webFetch(url, options) };
}

function init(apiKey: string, userId?: string, appVersion?: string): void {
  amplitude.init(apiKey, userId, {
    appVersion,
    // CapacitorCookies가 document.cookie를 패치하므로 쿠키 저장을 피한다
    identityStorage: "localStorage",
    autocapture: {
      sessions: true,
      attribution: true,
      pageViews: false,
      formInteractions: false,
      fileDownloads: false,
      // 켜 두면 모든 이벤트에 쿼리스트링 포함 URL이 실린다 (OAuth code, 결제 ID, 검색어)
      pageUrlEnrichment: false,
    },
    trackingOptions: { ipAddress: false },
    // 콘솔의 원격 설정이 위 autocapture 값을 덮어쓰지 못하게 한다
    remoteConfig: { fetchRemoteConfig: false },
    httpClient: createHttpClient(),
  });
}

export function createAmplitudeProvider(
  apiKey: string,
  userId?: string,
): AnalyticsProvider {
  if (Capacitor.isNativePlatform()) {
    // 초기화 전에 들어온 호출은 SDK가 큐에 쌓았다가 초기화 후 처리한다
    App.getInfo()
      .then((info) => init(apiKey, userId, info.version))
      .catch(() => init(apiKey, userId));
  } else {
    // 웹은 라우터가 URL(UTM)을 바꾸기 전에 초기화해야 유입 정보가 잡힌다
    init(apiKey, userId);
  }

  // Browser SDK는 앱에서도 플랫폼을 Web으로만 기록해서 직접 구분한다
  const appPlatform = Capacitor.getPlatform();

  return {
    track: (name, props) => {
      amplitude.track(name, { ...props, app_platform: appPlatform });
    },
    // 기기 ID를 새로 받은 뒤 식별한다. 같은 기기 ID로 회원 번호가 실리면
    // Amplitude가 비회원 시절 기록을 그 회원에게 이어 붙이기 때문이다.
    identify: (id) => {
      amplitude.reset();
      amplitude.setUserId(id);
    },
    reset: () => amplitude.reset(),
  };
}
