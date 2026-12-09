import { useEffect, useState } from "react";
import { useLocation, useNavigate, Outlet } from "react-router";
import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { useQueryClient } from "@tanstack/react-query";
import { DialogBox } from "@/components/common/DialogBox";
import GlobalLoginDialog from "@/components/common/GlobalLoginDialog";
import { useNewPostState } from "@/store/useNewPostState.store";
import { useAuthStore } from "@/store/useAuth.store";
import { usePushNotifications } from "@/hooks/notifications";
import { setOnSessionExpired } from "@/lib/setUpInterceptors";
import { trackScreenView } from "@/lib/analytics/screen";

// 이탈 시 입력값이 날아가는 가입 단계. /auth/terms는 메인에서 push로 들어오는
// 약관 열람 페이지라 제외(뒤로가기가 원래 화면으로 돌아가야 한다).
const SIGNUP_PATHS = ["/auth/agreement", "/auth/onboarding"];

export default function RootLayout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const isSignedIn = !!user;
  const [isExitDialogOpen, setIsExitDialogOpen] = useState(false);

  // 로그인 상태일 때만 푸시 토큰 등록/리스너 활성화
  // (로그인 순간뿐 아니라 이미 로그인된 세션으로 앱을 재실행한 경우도 커버)
  usePushNotifications(!!user, navigate);

  // 로그아웃 직후처럼 경로는 그대로인 채 로그인 상태만 바뀌어도 다시 판단한다
  useEffect(() => {
    trackScreenView(pathname, isSignedIn);
  }, [pathname, isSignedIn]);

  // 토큰 재발급 실패 등으로 세션이 끊기면 인터셉터가 알려준다.
  // 여기서 정리하지 않으면 토큰만 사라진 채 앱은 계속 로그인 상태로 보인다
  useEffect(() => {
    setOnSessionExpired(() => {
      queryClient.clear();
      navigate("/auth/login", { replace: true });

      // 화면 이동(렌더링)이 끝난 뒤에 유저 상태를 지운다 (로그아웃 처리와 동일한 순서)
      setTimeout(() => {
        useAuthStore.getState().clearUser();
      }, 100);
    });

    return () => setOnSessionExpired(null);
  }, [navigate, queryClient]);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    // Promise 자체를 붙잡아, resolve 타이밍과 무관하게 클린업에서 리스너를 제거한다.
    const handlePromise = App.addListener("backButton", ({ canGoBack }) => {
      // 종료 다이얼로그가 떠 있으면 뒤로가기는 다이얼로그만 닫는다
      // (DialogBox의 useDismiss는 pointerdown/Escape만 처리 — 안드로이드 back은 안 잡힘)
      if (isExitDialogOpen) {
        setIsExitDialogOpen(false);
        return;
      }

      // 게시글 등록 직후엔 하드웨어 뒤로가기도 이전 작성 단계가 아니라 피드로 이동
      if (useNewPostState.getState().isNewPost) {
        useNewPostState.getState().setIsNewPost(false);
        navigate("/photoFeed");
        return;
      }

      // 가입 플로우(약관/온보딩)에서 뒤로가기는 항상 로그인으로 되돌린다.
      // canGoBack보다 먼저 판정해야 한다 — 로그인 다이얼로그로 진입하면 /auth/login이
      // push라 히스토리가 남고, canGoBack 분기에 먼저 걸려 입력 중이던 가입 정보가 날아간다.
      // (이벤트 발생 시점에 읽어야 리스너 재등록 없이 최신 경로가 잡힌다)
      if (SIGNUP_PATHS.includes(window.location.pathname)) {
        navigate("/auth/login", { replace: true });
        return;
      }

      if (canGoBack) {
        navigate(-1);
        return;
      }

      // 뒤로 갈 히스토리가 없음(=뒤로가기 시 앱 종료): 즉시 종료 대신 확인 다이얼로그
      setIsExitDialogOpen(true);
    });

    return () => {
      handlePromise.then((handle) => handle.remove());
    };
  }, [navigate, isExitDialogOpen]);

  return (
    <div className="min-h-dvh w-full bg-neutral-900 text-neutral-100">
      <GlobalLoginDialog />
      <DialogBox
        isOpen={isExitDialogOpen}
        title="파인더스 앱 닫기"
        description="파인더스를 종료하시겠어요?"
        cancelText="아니오"
        onCancel={() => setIsExitDialogOpen(false)}
        confirmText="네"
        onConfirm={() => App.exitApp()}
      />
      {/* safe-area + 중앙 레이아웃(PC) + 패딩(모바일) */}
      <div className="mx-auto flex min-h-dvh w-full max-w-120 flex-col px-4 pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:px-6 lg:px-8">
        {/* Rootlayout으로 감싸진 모든 컴포넌트 렌더링*/}
        <main className="flex min-h-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
