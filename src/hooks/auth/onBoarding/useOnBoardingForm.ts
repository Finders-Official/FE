import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import type { TermsType } from "@/types/auth";
import { useDebouncedValue, useDebouncedTrue } from "@/hooks/common";
import { useShakeTrigger } from "@/hooks/common/useShakeTrigger";
import {
  extractPhoneVerifyErrorCode,
  useConfirmPhoneVerification,
  useNicknameCheck,
  useRequestPhoneVerification,
} from "@/hooks/member";
import { PHONE_ALREADY_REGISTERED_CODE } from "@/constants/member/phone.constant";
import { tokenStorage } from "@/utils/tokenStorage";
import { commitPendingSignupProvider } from "@/utils/auth/recentLoginProvider";
import { track } from "@/lib/analytics";
import { consumePendingSignupPrompt } from "@/lib/analytics/pendingSignupPrompt";
import { useSocialSignup } from "./useSignUp";
import { useAuthStore } from "@/store/useAuth.store";

type PhonePurpose = "SIGNUP" | "MY_PAGE";

type Options = {
  phonePurpose?: PhonePurpose;
  agreedTermTypes?: TermsType[];
};

function isValidNickname(n: string) {
  return /^[a-zA-Z0-9가-힣]{2,8}$/.test(n);
}

export function useOnBoardingForm(options?: Options) {
  const navigate = useNavigate();

  const phonePurpose: PhonePurpose = options?.phonePurpose ?? "SIGNUP";
  const agreedTermTypes = options?.agreedTermTypes ?? [];

  const [isSending, setIsSending] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [nickname, setNickname] = useState("");
  const [phone, setPhone] = useState("");
  const [verifiedNumber, setVerifiedNumber] = useState("");
  const [remainSec, setRemainSec] = useState(0);

  const [requestId, setRequestId] = useState<string | null>(null);
  const [verifiedPhoneToken, setVerifiedPhoneToken] = useState<string | null>(
    null,
  );

  const [phoneVerifyMessage, setPhoneVerifyMessage] = useState<string>(""); // 성공 문구
  const [phoneVerifyError, setPhoneVerifyError] = useState<string>(""); // 실패 문구
  const [isDuplicatePhone, setIsDuplicatePhone] = useState(false); // 이미 가입된 번호 안내

  // 닉네임 인증
  const debouncedNickname = useDebouncedValue(nickname, 400);
  const nicknameTrimmed = useMemo(
    () => debouncedNickname.trim(),
    [debouncedNickname],
  );
  const nicknameValid = useMemo(
    () => isValidNickname(nicknameTrimmed),
    [nicknameTrimmed],
  );
  const rawTrimmed = nickname.trim();
  const isTyping = rawTrimmed !== nicknameTrimmed;

  const {
    data: nicknameRes,
    isFetching: isCheckingNickname,
    error: nicknameError,
  } = useNicknameCheck(nicknameTrimmed, { enabled: nicknameValid, retry: 0 });

  const nicknameAvailable = nicknameRes?.data.available ?? false;

  const nicknameStatusText =
    nickname.length === 0
      ? ""
      : !nicknameValid
        ? "2~8자, 한글/영문/숫자만 가능해요."
        : isCheckingNickname || isTyping
          ? "닉네임 확인 중..."
          : nicknameError
            ? "닉네임 확인에 실패했어요."
            : nicknameAvailable
              ? "사용 가능한 닉네임이에요."
              : "이미 사용 중인 닉네임이에요.";

  const isNicknameErrorText =
    nicknameStatusText === "2~8자, 한글/영문/숫자만 가능해요." ||
    nicknameStatusText === "닉네임 확인에 실패했어요." ||
    nicknameStatusText === "이미 사용 중인 닉네임이에요.";

  const hasNicknameInput = nicknameTrimmed.length > 0;

  const isDuplicateNickname =
    hasNicknameInput &&
    nicknameValid &&
    !isCheckingNickname &&
    !nicknameError &&
    nicknameRes !== undefined &&
    nicknameAvailable === false;

  const isInvalidNickname = hasNicknameInput && !nicknameValid;

  const isNicknameError = isInvalidNickname || isDuplicateNickname;

  // 닉네임 에러 깜빡임 방지
  const debouncedNicknameError = useDebouncedTrue(isNicknameError, 100);

  const nicknameBorderClass =
    debouncedNicknameError && isNicknameErrorText
      ? "transition-colors duration-[var(--duration-quick)] ease-smooth-out border-orange-500"
      : undefined;

  const nicknameTextClass =
    debouncedNicknameError && isNicknameErrorText
      ? "transition-colors duration-[var(--duration-quick)] ease-smooth-out text-orange-500"
      : undefined;

  // 폰 인증
  const setUser = useAuthStore((s) => s.setUser);

  const { mutate: requestCode, isPending: isRequestingCode } =
    useRequestPhoneVerification({
      onSuccess: (res) => {
        //지금 요청이 재발송인지 판단
        const isResend = isSending;

        setIsSending(true);
        setRemainSec(res.data.expiresIn);
        setRequestId(res.data.requestId);

        setIsVerified(false);
        setVerifiedPhoneToken(null);

        setPhoneVerifyError("");
        if (isResend) {
        setPhoneVerifyMessage("인증번호를 재발송 하였습니다.");
      } else {
        setPhoneVerifyMessage(""); // 첫 발송은 굳이 문구 안 띄움
      }
        // prettier-ignore
      },
      onError: (e) => {
        if (extractPhoneVerifyErrorCode(e) === PHONE_ALREADY_REGISTERED_CODE) {
          setIsDuplicatePhone(true);
          return;
        }
        console.error(e.message);
      },
    });

  const { mutate: confirmCode, isPending: isConfirmingCode } =
    useConfirmPhoneVerification({
      onSuccess: (res) => {
        if (res.data.phoneVerified) {
          setIsVerified(true);
          setVerifiedPhoneToken(res.data.verifiedPhoneToken);

          setPhoneVerifyMessage("인증이 완료되었습니다.");
          setPhoneVerifyError("");
        } else {
          setIsVerified(false);
          setVerifiedPhoneToken(null);

          setPhoneVerifyMessage("");
          setPhoneVerifyError("인증번호가 올바르지 않습니다.");
        }
      },
      onError: (e) => {
        console.error(e.message);
        setIsVerified(false);
        setVerifiedPhoneToken(null);

        setPhoneVerifyMessage("");
        setPhoneVerifyError("인증번호를 재발송해주세요.");
      },
    });

  useEffect(() => {
    if (!isSending) return;
    if (remainSec <= 0) return;

    const id = window.setTimeout(() => setRemainSec((prev) => prev - 1), 1000);
    return () => window.clearTimeout(id);
  }, [isSending, remainSec]);

  // 폰 상태 문구
  const phoneStatusText = useMemo(() => {
    if (phoneVerifyError) return phoneVerifyError;
    if (phoneVerifyMessage) return phoneVerifyMessage;
    return "";
  }, [phoneVerifyError, phoneVerifyMessage]);

  const isPhoneError = phoneVerifyError.length > 0;

  //깜빡임 방지: 에러 ON을 100ms 지연
  const debouncedPhoneError = useDebouncedValue(isPhoneError, 100);

  const phoneBorderClass = debouncedPhoneError
    ? "transition-colors duration-[var(--duration-quick)] ease-smooth-out border-orange-500"
    : undefined;

  const phoneTextClass = debouncedPhoneError
    ? "transition-colors duration-[var(--duration-quick)] ease-smooth-out text-orange-500"
    : undefined;

  // 닉네임/전화 인증 오류가 새로 나타날 때 입력창 흔들기
  const { shakeKey: nicknameShakeKey, shake: shakeNickname } =
    useShakeTrigger();
  const { shakeKey: phoneShakeKey, shake: shakePhone } = useShakeTrigger();

  const nicknameErrorVisible = debouncedNicknameError && isNicknameErrorText;
  const prevNicknameErrorVisible = useRef(false);
  useEffect(() => {
    if (nicknameErrorVisible && !prevNicknameErrorVisible.current) {
      shakeNickname();
    }
    prevNicknameErrorVisible.current = nicknameErrorVisible;
  }, [nicknameErrorVisible, shakeNickname]);

  const prevPhoneErrorVisible = useRef(false);
  useEffect(() => {
    if (debouncedPhoneError && !prevPhoneErrorVisible.current) {
      shakePhone();
    }
    prevPhoneErrorVisible.current = debouncedPhoneError;
  }, [debouncedPhoneError, shakePhone]);

  // 인증 완료 후 비활성화를 위함
  const lockPhoneForm = isVerified;

  const canSubmit =
    isVerified && !!verifiedPhoneToken && nicknameValid && nicknameAvailable;

  const { mutate: completeSignup, isPending: isCompleting } = useSocialSignup({
    onSuccess: (res) => {
      // 가입이 끝났으므로 임시 보관한 provider를 "최근 로그인"으로 확정
      commitPendingSignupProvider();
      tokenStorage.setTokens({
        accessToken: res.data.accessToken,
        signupToken: null,
      });
      // setUser가 보관값을 지우므로(initAnalytics 구독) 먼저 꺼낸다
      const signupPrompt = consumePendingSignupPrompt();
      setUser({
        memberId: res.data.member.memberId,
        nickname: res.data.member.nickname,
      });
      track(
        "sign_up_completed",
        signupPrompt
          ? { signup_source: "signup_prompt", ...signupPrompt }
          : { signup_source: "initial_screen" },
      );
      navigate(`/auth/login?welcome=1&nonce=${crypto.randomUUID()}`, {
        replace: true,
      });
    },
    onError: (e) => console.error(e.message),
  });

  const clearPhoneMessages = () => {
    setPhoneVerifyMessage("");
    setPhoneVerifyError("");
  };

  // 전화번호 변경 시 인증 진행 상태 전체 초기화
  const resetPhoneVerification = () => {
    setIsSending(false);
    setRemainSec(0);
    setVerifiedNumber("");
    setIsVerified(false);
    setRequestId(null);
    setVerifiedPhoneToken(null);
    clearPhoneMessages();
  };

  const handleSend = () => requestCode({ phone, purpose: phonePurpose });

  const handleVerify = () => {
    if (!requestId) return;
    if (verifiedNumber.length !== 6) return;

    //확인 누를 때 이전 문구 초기화
    clearPhoneMessages();

    confirmCode({ requestId, code: verifiedNumber });
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 11);
    setPhone(digits);
    resetPhoneVerification();
  };

  const handleVerifiedNumberChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
    setVerifiedNumber(digits);
    clearPhoneMessages();
  };

  const initPhone = (rawPhone: string) => {
    const digits = rawPhone.replace(/\D/g, "").slice(0, 11);
    setPhone(digits);
    resetPhoneVerification();
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    if (!verifiedPhoneToken) return;

    completeSignup({
      nickname: nicknameTrimmed,
      phone,
      verifiedPhoneToken,
      agreedTermTypes,
    });
  };

  return {
    // state
    isSending,
    isVerified,
    nickname,
    phone,
    verifiedNumber,
    remainSec,
    nicknameStatusText,
    canSubmit,

    // pending flags
    isRequestingCode,
    isConfirmingCode,
    isCompleting,

    // setters/handlers
    setNickname,
    handleSend,
    handleVerify,
    handlePhoneChange,
    handleVerifiedNumberChange,
    handleSubmit,

    // nickname edit
    nicknameTrimmed,
    nicknameValid,
    nicknameAvailable,
    isCheckingNickname,
    nicknameBorderClass,
    nicknameTextClass,

    // phone edit
    verifiedPhoneToken,
    initPhone,
    phonePurpose,

    // phone status like nickname
    phoneStatusText,
    phoneBorderClass,
    phoneTextClass,
    lockPhoneForm,

    // 이미 가입된 번호 안내
    isDuplicatePhone,
    closeDuplicatePhoneDialog: () => setIsDuplicatePhone(false),

    // shake keys
    nicknameShakeKey,
    phoneShakeKey,
  };
}
