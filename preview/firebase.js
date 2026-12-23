// Isolated preview build only. No Firebase initialization, persistence or billing.
const mode = new URLSearchParams(window.location.search).get('scenario');
const member = mode === 'guest' ? null : {
  uid: 'demo', role: 'free', displayName: '체험 회원', email: 'demo@example.invalid',
  emailVerified: mode !== 'unverified', couponCount: mode === 'empty' ? 0 : 3
};
export function onAuthChanged(callback) {
  callback(member);
  return () => {};
}
export const setAuthLanguage = () => {};
export const getUserProfile = async () => member;
export const getUserTarotHistory = async () => [];
export const getUserPaymentHistory = async () => [];
export async function determineCardCountAPI() {
  await new Promise(resolve => setTimeout(resolve, 420));
  return { data: { cardCount: 3 } };
}
export const getTarotReadingAPI = async ({locale}) => ({ data: {
  interpretation: locale === 'en'
    ? 'Preview only. Your cards were selected successfully. No request or payment was sent.'
    : '체험용 예시입니다. 카드 선택이 완료되었습니다. 실제 AI 해석을 요청하거나 쿠폰을 차감하지 않았습니다.'
}});
export const getFollowUpReadingAPI = getTarotReadingAPI;
const unavailable = async () => { throw new Error('체험 모드에서는 사용할 수 없습니다.'); };
export { unavailable as signInUser, unavailable as signUpUser, unavailable as signOutUser,
  unavailable as updateUserProfile, unavailable as resetPassword, unavailable as reloadCurrentUser,
  unavailable as resendVerificationEmailAPI, unavailable as deleteCurrentUserAccount };
