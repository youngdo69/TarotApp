import React, { createContext, useState, useEffect, useContext, useCallback } from 'react';
import { 
  signInUser, 
  signUpUser, 
  signOutUser, 
  onAuthChanged, 
  getUserTarotHistory,
  updateUserProfile,
  resetPassword,
  reloadCurrentUser,
  resendVerificationEmailAPI,
  deleteCurrentUserAccount
} from '../firebase';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);

  // Firebase Auth 상태 리스너 및 Firestore 데이터 동기화
  useEffect(() => {
    const unsubscribe = onAuthChanged(async (freshUser) => {
      setUser(freshUser);
      setLoading(false);

      if (freshUser) {
        // 로그인한 사용자의 타로 리딩 히스토리 로드
        try {
          const list = await getUserTarotHistory(freshUser.uid);
          setHistory(list);
        } catch (error) {
          console.error("타로 히스토리 로드 실패:", error);
        }
      } else {
        setHistory([]);
      }
    });

    return () => unsubscribe();
  }, []);

  // 로그인 함수 (Firebase Auth 연동 & 이메일/비밀번호 분기 피드백 제공)
  const login = async (email, password) => {
    // 0. 어드민 계정("angeltarot") 이메일 변환 처리
    const isSystemAdmin = email === 'angeltarot';
    const effectiveEmail = isSystemAdmin ? 'angeltarot@goodtarot.com' : email;

    try {
      // 1. 실제 Firebase 로그인 바로 시도
      const res = await signInUser(effectiveEmail, password);

      // 어드민 계정 로그인 성공 시 Firestore에 role이 admin이 아니거나 없을 경우 강제 지정
      if (isSystemAdmin && res.user && res.user.role !== 'admin') {
        const updatedUser = await updateUserProfile(res.user.uid, { role: 'admin', couponCount: 9999 });
        return { success: true, user: { ...res.user, ...updatedUser } };
      }

      return { success: true, user: res.user };
    } catch (error) {
      console.error("로그인 에러:", error);
      
      // 어드민 자동 가입 예외 처리: 로그인 실패했지만 비밀번호가 일치하고 어드민인 경우
      // (예: 계정이 없어서 auth/user-not-found 또는 auth/invalid-credential 등이 발생한 경우)
      if (isSystemAdmin && password === '11jsreal!!' && (
        error.code === 'auth/user-not-found' || 
        error.code === 'auth/invalid-credential' || 
        error.message?.includes('user-not-found') ||
        error.message?.includes('INVALID_LOGIN_CREDENTIALS')
      )) {
        try {
          console.log("어드민 계정이 없어 회원가입을 통해 계정을 자동 생성합니다.");
          const signupRes = await signUpUser(effectiveEmail, password, '관리자');
          await updateUserProfile(signupRes.user.uid, { role: 'admin', couponCount: 9999 });
          return { success: true, user: { ...signupRes.user, role: 'admin', couponCount: 9999 } };
        } catch (signupError) {
          console.error("어드민 자동 가입 에러:", signupError);
        }
      }

      let message = "로그인 중 오류가 발생했습니다. 다시 시도해 주세요.";
      
      // Firebase API 키 오류 예외 처리
      if (error.code === 'auth/api-key-not-valid' || error.message?.includes('api-key-not-valid')) {
        message = "서버의 Firebase API Key가 올바르지 않거나 설정되지 않았습니다. .env 파일의 REACT_APP_FIREBASE_API_KEY 설정을 확인해 주세요.";
      } else if (error.code === 'auth/user-withdrawn') {
        message = error.message;
      } else if (
        error.code === 'auth/user-not-found' ||
        error.message?.includes('user-not-found')
      ) {
        message = "등록되지 않거나 강제 탈퇴된 계정입니다. 신규 회원가입을 진행해 주세요.";
      } else if (
        error.code === 'auth/wrong-password' || 
        error.code === 'auth/invalid-credential' || 
        error.message?.includes('INVALID_LOGIN_CREDENTIALS') || 
        error.message?.includes('wrong-password')
      ) {
        message = "등록되지 않았거나 이메일/비밀번호가 틀립니다. 신규 회원가입이 필요할 수 있습니다.";
      } else if (error.message) {
        message = error.message;
      }
      return { success: false, message };
    }
  };

  // 회원가입 함수 (Firebase Auth 연동)
  const signup = async (email, password, displayName) => {
    try {
      const res = await signUpUser(email, password, displayName);
      return { 
        success: true, 
        user: res.user,
        emailVerificationSent: res.emailVerificationSent,
        verificationError: res.verificationError
      };
    } catch (error) {
      console.error("회원가입 에러:", error);
      let message = "회원가입 중 오류가 발생했습니다.";
      if (error.code === 'auth/email-already-in-use') {
        message = "이미 사용 중인 이메일입니다.";
      } else if (error.code === 'auth/weak-password') {
        message = "비밀번호는 6자리 이상이어야 합니다.";
      } else if (error.message) {
        message = error.message;
      }
      return { success: false, message };
    }
  };

  // 로그아웃 함수 (Firebase Auth 연동)
  const logout = async () => {
    try {
      await signOutUser();
      setUser(null);
      setHistory([]);
      return { success: true };
    } catch (error) {
      console.error("로그아웃 에러:", error);
      return { success: false };
    }
  };

  // 1회 무료 쿠폰 발급 함수 (Firestore 직접 업데이트)
  const claimFreeCoupon = async () => {
    if (!user) return { success: false, message: '로그인이 필요합니다.' };
    if (user.usedFreeCoupon) {
      return { success: false, message: '이미 1회 무료 쿠폰을 발급받으셨습니다.' };
    }

    try {
      const updatedData = await updateUserProfile(user.uid, {
        couponCount: (user.couponCount || 0) + 1,
        usedFreeCoupon: true
      });
      // snapshot에 의해 user가 자동 갱신되지만 상태에 대한 즉시 반응 보강
      setUser(prev => prev ? { ...prev, ...updatedData } : null);
      return { success: true };
    } catch (error) {
      console.error("무료 쿠폰 지급 오류:", error);
      return { success: false, message: error.message || '쿠폰 지급 처리에 실패했습니다.' };
    }
  };

  // 타로 히스토리 실시간 새로고침
  const refreshHistory = useCallback(async () => {
    if (user) {
      try {
        const list = await getUserTarotHistory(user.uid);
        setHistory(list);
      } catch (error) {
        console.error("히스토리 갱신 실패:", error);
      }
    }
  }, [user]);

  // 비밀번호 재설정 이메일 전송 함수 (Firestore 선검증 및 디버깅 예외 처리)
  // 이메일 인증 상태 새로고침 및 동기화
  const checkEmailVerification = async () => {
    try {
      const refreshedUser = await reloadCurrentUser();
      if (refreshedUser) {
        setUser(prev => prev ? { ...prev, emailVerified: refreshedUser.emailVerified } : null);
        return { success: true, emailVerified: refreshedUser.emailVerified };
      }
      return { success: false, message: '로그인된 유저가 없습니다.' };
    } catch (error) {
      console.error("이메일 상태 갱신 에러:", error);
      return { success: false, message: error.message };
    }
  };

  // 이메일 인증 수동 재전송
  const resendVerificationEmail = async () => {
    try {
      const success = await resendVerificationEmailAPI();
      return { success, message: success ? '인증 메일이 재전송되었습니다.' : '전송에 실패했습니다.' };
    } catch (error) {
      console.error("인증 메일 재전송 에러:", error);
      return { success: false, message: error.message };
    }
  };

  const sendPasswordReset = async (email) => {
    try {
      // 1. Firestore 선검증 없이 바로 실제 비밀번호 재설정 메일 발송 시도
      await resetPassword(email);
      return { success: true };
    } catch (error) {
      console.error("비밀번호 재설정 에러:", error);
      let message = "비밀번호 재설정 이메일 전송 중 오류가 발생했습니다.";
      
      // Firebase API 키 오류에 대한 친절한 디버깅 안내로 치환
      if (error.code === 'auth/api-key-not-valid' || error.message?.includes('api-key-not-valid')) {
        message = "서버의 Firebase API Key가 올바르지 않거나 설정되지 않았습니다. 프로젝트 루트에 .env 파일을 만들고 REACT_APP_FIREBASE_API_KEY 설정을 추가한 뒤 개발 서버를 재기동해 주세요.";
      } else if (error.code === 'auth/user-not-found' || error.message?.includes('user-not-found')) {
        message = "등록되지 않은 이메일 주소입니다.";
      } else if (error.code === 'auth/invalid-email') {
        message = "유효하지 않은 이메일 형식입니다.";
      } else if (error.message) {
        message = error.message;
      }
      return { success: false, message };
    }
  };

  // 회원 탈퇴 처리 함수
  const deleteAccount = async () => {
    try {
      await deleteCurrentUserAccount();
      // 탈퇴 성공 시 세션 정리
      setUser(null);
      setHistory([]);
      return { success: true };
    } catch (error) {
      console.error("회원 탈퇴 처리 실패:", error);
      let message = "회원 탈퇴 처리 중 오류가 발생했습니다.";
      if (error.code === 'auth/requires-recent-login' || error.message?.includes('requires-recent-login')) {
        message = "보안을 위해 최근 로그인 기록이 필요합니다. 로그아웃 후 다시 로그인하여 탈퇴를 진행해 주세요.";
      } else if (error.message) {
        message = error.message;
      }
      return { success: false, message, code: error.code };
    }
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading,
      history, 
      login, 
      signup, 
      logout, 
      claimFreeCoupon,
      refreshHistory,
      sendPasswordReset,
      checkEmailVerification,
      resendVerificationEmail,
      deleteAccount
    }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
