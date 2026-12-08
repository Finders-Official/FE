import type { AnalyticsEventMap } from "@/types/analytics/events";

// 분석 도구(Amplitude, GA4 등) 하나에 대응하는 어댑터
export type AnalyticsProvider = {
  track: (name: string, props?: Record<string, unknown>) => void;
  identify: (userId: string) => void;
  reset: () => void;
};

type EventWithoutProps = {
  [K in keyof AnalyticsEventMap]: AnalyticsEventMap[K] extends undefined
    ? K
    : never;
}[keyof AnalyticsEventMap];
type EventWithProps = Exclude<keyof AnalyticsEventMap, EventWithoutProps>;

// 등록된 provider가 없으면(키 미설정 환경) 모든 호출이 no-op이 된다
const providers: AnalyticsProvider[] = [];

export function addProvider(provider: AnalyticsProvider): void {
  providers.push(provider);
}

// 분석 전송 실패가 사용자 동작(클릭·화면 전환)을 막지 않게 provider별로 격리한다
function forEachProvider(fn: (provider: AnalyticsProvider) => void): void {
  for (const provider of providers) {
    try {
      fn(provider);
    } catch (e) {
      console.error("analytics provider 호출에 실패했습니다.", e);
    }
  }
}

export function track(name: EventWithoutProps): void;
export function track<K extends EventWithProps>(
  name: K,
  props: AnalyticsEventMap[K],
): void;
export function track(name: string, props?: Record<string, unknown>): void {
  forEachProvider((provider) => provider.track(name, props));
}

export function identify(userId: string): void {
  forEachProvider((provider) => provider.identify(userId));
}

export function reset(): void {
  forEachProvider((provider) => provider.reset());
}
