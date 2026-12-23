/**
 * src/firebase.js
 * 
 * Firebase Client SDK (Auth, Firestore, Functions) 초기화 모듈.
 * 로컬 Mocking(LocalStorage) 코드를 제거하고, 실제 Firebase 상용 서버리스 인프라와 연결합니다.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword as fbSignIn,
  createUserWithEmailAndPassword as fbCreateUser,
  signOut as fbSignOut,
  onAuthStateChanged as fbOnAuthStateChanged,
  updateProfile as fbUpdateProfile,
  sendPasswordResetEmail as fbSendPasswordResetEmail,
  sendEmailVerification as fbSendEmailVerification,
  deleteUser as fbDeleteUser
} from 'firebase/auth';
import { 
  getFirestore,
  collection as fbCollection,
  doc as fbDoc,
  getDoc as fbGetDoc,
  getDocs as fbGetDocs,
  setDoc as fbSetDoc,
  updateDoc as fbUpdateDoc,
  query as fbQuery,
  where as fbWhere,
  onSnapshot
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';

// 환경 변수 설정 검사 (CRA 빌드 기준 REACT_APP_ 접두사 사용)
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

// Fallback 설정 (환경변수가 없을 경우 로컬 개발용 Firebase 에뮬레이터 연결을 위한 디폴트 프로젝트명 사용)
const defaultProjectId = "youngdo69-tarotapp";
const config = firebaseConfig.projectId ? firebaseConfig : {
  apiKey: "mock-api-key-for-local-development",
  authDomain: `${defaultProjectId}.firebaseapp.com`,
  projectId: defaultProjectId,
  storageBucket: `${defaultProjectId}.appspot.com`,
  appId: "1:12345678:web:abcdefg"
};

const app = getApps().length === 0 ? initializeApp(config) : getApp();
const auth = getAuth(app);

// 기본 인증 메일 언어 설정 (기본 한글: 'ko')
try {
  auth.useDeviceLanguage();
} catch (e) {
  // ignore
}
auth.languageCode = (typeof window !== 'undefined' && localStorage.getItem('language')) || 'ko';

export const setAuthLanguage = (lang) => {
  if (auth) {
    if (!lang || lang === 'ko') {
      auth.languageCode = 'ko';
    } else {
      auth.languageCode = lang;
    }
  }
};

const db = getFirestore(app);
const functions = getFunctions(app, "us-central1"); // 기본 us-central1 리전

// Firebase Functions Callable 인스턴스
export const verifyPaymentAPI = httpsCallable(functions, 'verifyPayment');
export const getTarotReadingAPI = httpsCallable(functions, 'getTarotReading');
export const determineCardCountAPI = httpsCallable(functions, 'determineCardCount');
export const getFollowUpReadingAPI = httpsCallable(functions, 'getFollowUpReading');
export const deleteUserByAdminAPI = httpsCallable(functions, 'deleteUserByAdmin');

// -------------------------------------------------------------
// USER & TAROT INTERFACE FUNCTIONS (Firebase Real Integration)
// -------------------------------------------------------------

/**
 * 1. 회원가입 (Sign Up)
 */
export const signUpUser = async (email, password, displayName) => {
  const userCredential = await fbCreateUser(auth, email, password);
  const user = userCredential.user;

  if (displayName) {
    await fbUpdateProfile(user, { displayName });
  }

  let emailVerificationSent = true;
  let verificationError = null;

  // 가입 즉시 인증 이메일 자동 전송
  try {
    auth.languageCode = (typeof window !== 'undefined' && localStorage.getItem('language')) || 'ko';
    await fbSendEmailVerification(user);
    console.log("인증 이메일 전송 완료 (언어:", auth.languageCode, ")");
  } catch (verifyError) {
    console.error("인증 이메일 전송 오류:", verifyError);
    emailVerificationSent = false;
    verificationError = verifyError.message || verifyError.code;
  }

  // Firestore에 유저 기본 정보 생성
  const userDocRef = fbDoc(db, 'users', user.uid);
  const userData = {
    uid: user.uid,
    email: user.email,
    displayName: displayName || user.displayName || user.email.split('@')[0],
    role: 'free', // 기본 회원 등급
    couponCount: 0, // 기본 쿠폰 개수
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await fbSetDoc(userDocRef, userData);

  return { user: { ...user, ...userData }, emailVerificationSent, verificationError };
};

/**
 * 2. 로그인 (Sign In)
 */
export const signInUser = async (email, password) => {
  const userCredential = await fbSignIn(auth, email, password);
  const user = userCredential.user;

  // Firestore 데이터와 연합해서 유저 정보 리턴
  const userDocRef = fbDoc(db, 'users', user.uid);
  const userDoc = await fbGetDoc(userDocRef);
  let userData = {};
  
  if (userDoc.exists()) {
    userData = userDoc.data();
    if (userData.status === 'withdrawn') {
      await fbSignOut(auth);
      const err = new Error("강제 탈퇴 처리된 계정입니다. 처음부터 신규 회원가입을 거쳐 이용해 주세요.");
      err.code = "auth/user-withdrawn";
      throw err;
    }
  } else {
    userData = {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName || user.email.split('@')[0],
      role: 'free',
      couponCount: 0,
      status: 'active',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await fbSetDoc(userDocRef, userData);
  }

  return { user: { ...user, ...userData } };
};

/**
 * 3. 로그아웃 (Sign Out)
 */
export const signOutUser = async () => {
  await fbSignOut(auth);
  return true;
};

/**
 * 4. 인증 상태 변경 감지 리스너 (실시간 Firestore 유저 프로필 동기화 포함)
 */
export const onAuthChanged = (callback) => {
  let unsubscribeUserSnapshot = null;

  const unsubscribeAuth = fbOnAuthStateChanged(auth, async (user) => {
    // 이전 구독 해제
    if (unsubscribeUserSnapshot) {
      unsubscribeUserSnapshot();
      unsubscribeUserSnapshot = null;
    }

    if (user) {
      const userDocRef = fbDoc(db, 'users', user.uid);
      
      // 유저의 Firestore 문서를 실시간 구독하여 role이나 couponCount 실시간 반영
      unsubscribeUserSnapshot = onSnapshot(userDocRef, (doc) => {
        if (doc.exists()) {
          callback({ ...user, ...doc.data() });
        } else {
          callback({ ...user, role: 'free', couponCount: 0 });
        }
      }, (error) => {
        console.error("Firestore user snapshot listener error:", error);
        callback(user);
      });
    } else {
      callback(null);
    }
  });

  // 전체 구독 취소 시 호출할 헬퍼 클로저 반환
  return () => {
    unsubscribeAuth();
    if (unsubscribeUserSnapshot) {
      unsubscribeUserSnapshot();
    }
  };
};

/**
 * 5. 유저 정보 조회 (Get User Profile)
 */
export const getUserProfile = async (uid) => {
  if (!uid) return null;
  try {
    const userDocRef = fbDoc(db, 'users', uid);
    const userDoc = await fbGetDoc(userDocRef);
    if (userDoc.exists()) {
      return userDoc.data();
    }
  } catch (error) {
    console.error("getUserProfile error:", error);
  }
  return null;
};

/**
 * 6. 유저 정보 업데이트 (회원 정보 수정 등)
 */
export const updateUserProfile = async (uid, updateData) => {
  const cleanData = {
    ...updateData,
    updatedAt: new Date().toISOString()
  };

  const userDocRef = fbDoc(db, 'users', uid);
  await fbUpdateDoc(userDocRef, cleanData);
  
  const userDoc = await fbGetDoc(userDocRef);
  return userDoc.data();
};

/**
 * 7. 타로 리딩 이력 목록 조회 (Get Tarot History)
 * Firestore 'tarot_history' 컬렉션에서 해당 사용자의 기록을 시간 역순으로 로드합니다.
 */
export const getUserTarotHistory = async (uid) => {
  const historyColRef = fbCollection(db, 'tarot_history');
  
  // 복합 색인이 필요 없는 단일 필드 쿼리 사용
  const q = fbQuery(
    historyColRef,
    fbWhere('uid', '==', uid)
  );
  
  const querySnapshot = await fbGetDocs(q);
  const historyList = [];
  
  querySnapshot.forEach((doc) => {
    const data = doc.data();
    let createdAtStr = '';
    
    if (data.createdAt) {
      if (typeof data.createdAt.toDate === 'function') {
        createdAtStr = data.createdAt.toDate().toISOString();
      } else if (typeof data.createdAt === 'string') {
        createdAtStr = data.createdAt;
      } else if (data.createdAt instanceof Date) {
        createdAtStr = data.createdAt.toISOString();
      } else if (data.createdAt.seconds) {
        createdAtStr = new Date(data.createdAt.seconds * 1000).toISOString();
      } else {
        createdAtStr = new Date().toISOString();
      }
    } else {
      createdAtStr = new Date().toISOString();
    }
    
    historyList.push({
      id: doc.id,
      ...data,
      createdAt: createdAtStr
    });
  });
  
  // 클라이언트 단에서 최신순 정렬
  historyList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  return historyList;
};

export const resetPassword = async (email) => {
  auth.languageCode = (typeof window !== 'undefined' && localStorage.getItem('language')) || 'ko';
  await fbSendPasswordResetEmail(auth, email);
  return true;
};

/**
 * 9. 현재 사용자 토큰 및 데이터 강제 갱신 (reload)
 */
export const reloadCurrentUser = async () => {
  if (auth.currentUser) {
    await auth.currentUser.reload();
    // ID Token 강제 갱신으로 백엔드 Cloud Function context.auth.token.email_verified 최신화
    await auth.currentUser.getIdToken(true);

    if (auth.currentUser.emailVerified) {
      try {
        const userDocRef = fbDoc(db, 'users', auth.currentUser.uid);
        await fbUpdateDoc(userDocRef, {
          emailVerified: true,
          updatedAt: new Date().toISOString()
        });
      } catch (e) {
        console.warn("Firestore emailVerified sync warning:", e);
      }
    }
    return auth.currentUser;
  }
  return null;
};

/**
 * 10. 이메일 인증 메일 수동 재전송
 */
export const resendVerificationEmailAPI = async () => {
  if (auth.currentUser) {
    auth.languageCode = (typeof window !== 'undefined' && localStorage.getItem('language')) || 'ko';
    await fbSendEmailVerification(auth.currentUser);
    return true;
  }
  return false;
};

/**
 * 8. 결제 내역 조회 (Get Payment History)
 * Firestore 'payments' 컬렉션에서 해당 사용자의 결제 내역을 시간 역순으로 로드합니다.
 */
export const getUserPaymentHistory = async (uid) => {
  const paymentsColRef = fbCollection(db, 'payments');
  
  // 복합 색인이 필요 없는 단일 필드 쿼리 사용
  const q = fbQuery(
    paymentsColRef,
    fbWhere('uid', '==', uid)
  );
  
  const querySnapshot = await fbGetDocs(q);
  const paymentList = [];
  
  querySnapshot.forEach((doc) => {
    const data = doc.data();
    let createdAtStr = '';
    
    if (data.createdAt) {
      if (typeof data.createdAt.toDate === 'function') {
        createdAtStr = data.createdAt.toDate().toISOString();
      } else if (typeof data.createdAt === 'string') {
        createdAtStr = data.createdAt;
      } else if (data.createdAt instanceof Date) {
        createdAtStr = data.createdAt.toISOString();
      } else if (data.createdAt.seconds) {
        createdAtStr = new Date(data.createdAt.seconds * 1000).toISOString();
      } else {
        createdAtStr = new Date().toISOString();
      }
    } else {
      createdAtStr = new Date().toISOString();
    }
    
    paymentList.push({
      id: doc.id,
      ...data,
      createdAt: createdAtStr
    });
  });
  
  // 클라이언트 단에서 최신순 정렬
  paymentList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  
  return paymentList;
};

/**
 * 11. 현재 로그인한 사용자 본인의 Auth 계정 삭제 및 Firestore 상태 변경
 */
export const deleteCurrentUserAccount = async () => {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("로그인된 사용자가 없습니다.");
  }
  
  const uid = currentUser.uid;

  // 1. Firestore 상태 업데이트 (status: withdrawn, withdrawalType: voluntary)
  const userDocRef = fbDoc(db, 'users', uid);
  await fbUpdateDoc(userDocRef, {
    status: 'withdrawn',
    withdrawalType: 'voluntary',
    withdrawnAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  });

  // 2. Auth 계정 삭제
  try {
    await fbDeleteUser(currentUser);
  } catch (error) {
    console.error("Auth 계정 삭제 오류:", error);
    throw error;
  }
};

export { auth, db };


