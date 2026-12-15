import { useNavigate, type NavigateOptions } from "react-router";
import { useAuthStore } from "@/store/useAuth.store";
import { useLoginModalStore } from "@/store/useLoginModal.store";
import type { SignupPromptTrigger } from "@/types/analytics/events";

export const useRequireAuth = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const openLoginModal = useLoginModalStore((state) => state.openLoginModal);

  // trigger: 비로그인이라 로그인 모달이 뜰 때 어디서 눌렀는지 (signup_prompt_viewed 속성)
  const requireAuth = (
    callback?: () => void,
    trigger?: SignupPromptTrigger,
  ) => {
    if (user) {
      callback?.();
    } else {
      openLoginModal(undefined, trigger);
    }
  };

  const requireAuthNavigate = (
    path: string,
    options?: NavigateOptions,
    trigger?: SignupPromptTrigger,
  ) => {
    requireAuth(() => navigate(path, options), trigger);
  };

  return { requireAuth, requireAuthNavigate };
};
