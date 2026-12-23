import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Award, Calendar, ChevronRight, MessageSquare, Compass, 
  X, Coins, User, Lock, CreditCard, KeyRound, 
  AlertCircle, ShieldCheck, Mail, CheckCircle, Pencil, FileText
} from 'lucide-react';
import { updateUserProfile, resetPassword, getUserPaymentHistory } from '../firebase';
import { useLanguage } from '../context/LanguageContext';

export default function Dashboard() {
  const { user, history, refreshHistory, deleteAccount } = useAuth();
  const navigate = useNavigate();
  const [selectedHistory, setSelectedHistory] = useState(null);
  const { language, t } = useLanguage();

  // 마운트 시 및 user 정보 획득 시 타로 히스토리 강제 갱신
  useEffect(() => {
    if (user?.uid) {
      refreshHistory();
    }
  }, [user, refreshHistory]);
  
  // 마이페이지 탭 상태 ('dashboard' | 'profile' | 'payments' | 'terms')
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // 프로필 수정 상태
  const [displayName, setDisplayName] = useState('');
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  // 비밀번호 변경 상태
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [pwdError, setPwdError] = useState('');

  // 결제 내역 상태
  const [payments, setPayments] = useState([]);
  const [paymentsLoading, setPaymentsLoading] = useState(false);
  const [paymentsError, setPaymentsError] = useState('');

  // 회원 탈퇴 관련 상태
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawalLoading, setWithdrawalLoading] = useState(false);
  const [withdrawalError, setWithdrawalError] = useState("");

  const isPremium = user?.role === 'premium';
  const couponCount = user?.couponCount || 0;
  const usedCount = history?.length || 0;
  const isEng = language === 'en';

  // 컴포넌트 마운트 및 user 정보 변경 시 동기화
  useEffect(() => {
    if (user?.displayName) {
      setDisplayName(user.displayName);
    } else if (user?.email) {
      setDisplayName(user.email.split('@')[0]);
    }
  }, [user]);

  // 탭 변경 시 결제 내역 조회 실행
  useEffect(() => {
    const loadPaymentHistory = async () => {
      setPaymentsLoading(true);
      setPaymentsError('');
      try {
        const data = await getUserPaymentHistory(user.uid);
        setPayments(data);
      } catch (err) {
        console.error("결제 내역 조회 오류:", err);
        setPaymentsError(t('paymentError'));
      } finally {
        setPaymentsLoading(false);
      }
    };

    if (activeTab === 'payments' && user?.uid) {
      loadPaymentHistory();
    }
  }, [activeTab, user]);

  // 닉네임 변경 핸들러
  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setProfileError(t('nicknameRequired'));
      return;
    }
    setProfileLoading(true);
    setProfileSuccess('');
    setProfileError('');
    try {
      await updateUserProfile(user.uid, { displayName: displayName.trim() });
      setProfileSuccess(t('nicknameUpdateSuccess'));
      setTimeout(() => setProfileSuccess(''), 3000);
    } catch (err) {
      console.error("프로필 수정 에러:", err);
      setProfileError(t('nicknameUpdateFail'));
    } finally {
      setProfileLoading(false);
    }
  };

  // 비밀번호 변경 메일 발송 핸들러
  const handleSendResetEmail = async () => {
    if (!user?.email) return;
    setPwdLoading(true);
    setPwdSuccess('');
    setPwdError('');
    try {
      await resetPassword(user.email);
      setPwdSuccess(t('pwdResetEmailSent'));
      setTimeout(() => setPwdSuccess(''), 5000);
    } catch (err) {
      console.error("비밀번호 재설정 이메일 에러:", err);
      setPwdError(t('pwdResetEmailFail'));
    } finally {
      setPwdLoading(false);
    }
  };

  // 날짜 변환 헬퍼 (초단위 제외 YYYY-MM-DD HH:mm)
  const formatDateTime = (isoString) => {
    if (!isoString) return '';
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return isoString;
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch (e) {
      return isoString;
    }
  };

  // 회원 탈퇴 제출 핸들러
  const handleWithdrawSubmit = async () => {
    setWithdrawalLoading(true);
    setWithdrawalError("");
    try {
      const res = await deleteAccount();
      if (res.success) {
        setShowWithdrawModal(false);
        alert("회원 탈퇴가 완료되었습니다. 그동안 이용해 주셔서 감사합니다.");
        navigate("/");
      } else {
        setWithdrawalError(res.message);
        setShowWithdrawModal(false);
      }
    } catch (err) {
      console.error("탈퇴 에러:", err);
      setWithdrawalError("회원 탈퇴 처리 중 오류가 발생했습니다.");
      setShowWithdrawModal(false);
    } finally {
      setWithdrawalLoading(false);
    }
  };

  return (
    <div className="min-h-screen py-28 px-4 sm:px-6 lg:px-8 relative overflow-visible bg-radial-cosmic">
      {/* 장식용 우주 반짝임 효과 */}
      <div className="absolute top-20 left-10 w-80 h-80 bg-purple-300 rounded-full filter blur-[100px] opacity-25 animate-pulse"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-indigo-300 rounded-full filter blur-[120px] opacity-25 animate-pulse delay-1000"></div>

      <div className="max-w-4xl mx-auto z-10 relative">
        
        {/* 마이페이지 제목 영역 */}
        <div className="text-center mb-10">
          <motion.h2 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl sm:text-4xl font-extrabold text-purple-950 font-serif tracking-wider"
          >
            {t('dashboardTitle')}
          </motion.h2>
          <p className="text-purple-800 mt-2 text-xs sm:text-sm">{t('dashboardSub')}</p>
        </div>

        {/* 1. 상단 회원 프로필 및 상담 메트릭 요약 카드 */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-6 sm:p-8 rounded-3xl border border-purple-100/50 shadow-2xl mb-8 flex flex-col gap-6"
        >
          {/* 유저 기본 정보 행 */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-6 border-b border-purple-200/50">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-gradient-to-tr from-purple-500/10 to-indigo-500/10 rounded-2xl border border-purple-300/30 shadow-inner">
                <Compass className="w-10 h-10 text-amber-600 animate-spin-slow" />
              </div>
              <div className="text-start">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-purple-950 font-bold text-xl tracking-tight">
                    {isEng ? `Hello, ${user?.displayName || user?.email?.split('@')[0]}` : `${user?.displayName || user?.email?.split('@')[0]} 님`}
                  </span>
                  {isPremium ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-gradient-to-r from-amber-400 to-amber-600 text-purple-950 flex items-center shadow-md shadow-amber-500/20">
                      <Award className="w-3 h-3 mr-0.5" />
                      <span>{t('vipPremium')}</span>
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100/80 text-purple-800 border border-purple-200">
                      {t('regularMember')}
                    </span>
                  )}
                </div>
                <p className="text-purple-800 text-xs mt-1.5 flex items-center">
                  <Mail className="w-3 h-3 mr-1 text-purple-600" />
                  {user?.email}
                </p>
              </div>
            </div>

            {/* 등급별 액션 버튼 */}
            {!isPremium && user && (
              <Link 
                to="/payment"
                className="w-full sm:w-auto py-2.5 px-5 text-center bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 hover:from-violet-700 hover:via-purple-700 hover:to-fuchsia-700 text-white font-bold rounded-xl shadow-lg shadow-purple-500/20 border border-purple-400/20 transition-all text-xs no-underline flex items-center justify-center space-x-1"
              >
                <Coins className="w-4 h-4 mr-1 text-amber-300" />
                <span>{t('rechargeCouponBtn')}</span>
              </Link>
            )}
          </div>

          {/* 타로 상담 횟수 메트릭 박스 */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white/40 backdrop-blur-sm p-4 rounded-2xl border border-purple-200/40 text-center shadow-sm">
              <span className="text-xs font-semibold text-purple-800 block mb-1">{t('usedCountMetric')}</span>
              <span className="text-2xl sm:text-3xl font-extrabold text-purple-950 font-serif">
                {usedCount} <span className="text-xs sm:text-sm font-normal">{t('timesUnit')}</span>
              </span>
            </div>
            <div className="bg-white/40 backdrop-blur-sm p-4 rounded-2xl border border-purple-200/40 text-center shadow-sm">
              <span className="text-xs font-semibold text-purple-800 block mb-1">{t('remainCountMetric')}</span>
              <span className="text-2xl sm:text-3xl font-extrabold text-amber-700 font-serif">
                {isPremium ? (
                  <span className="text-xl sm:text-2xl text-transparent bg-clip-text bg-gradient-to-r from-amber-500 to-amber-700 font-extrabold">{t('unlimitedText')}</span>
                ) : (
                  <>
                    {couponCount} <span className="text-xs sm:text-sm font-normal text-purple-950">{t('timesUnit')}</span>
                  </>
                )}
              </span>
            </div>
          </div>
        </motion.div>

        {/* 2. 마이페이지 탭 메뉴 */}
        <div className="grid grid-cols-2 md:flex border-b border-purple-200/60 mb-6 gap-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 py-3 px-2 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center justify-center space-x-1.5 bg-transparent ${
              activeTab === 'dashboard'
                ? 'border-purple-600 text-purple-950 scale-105'
                : 'border-transparent text-purple-600/70 hover:text-purple-950'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>{t('tabDashboard')}</span>
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex-1 py-3 px-2 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center justify-center space-x-1.5 bg-transparent ${
              activeTab === 'profile'
                ? 'border-purple-600 text-purple-950 scale-105'
                : 'border-transparent text-purple-600/70 hover:text-purple-950'
            }`}
          >
            <User className="w-4 h-4" />
            <span>{t('tabProfile')}</span>
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`flex-1 py-3 px-2 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center justify-center space-x-1.5 bg-transparent ${
              activeTab === 'payments'
                ? 'border-purple-600 text-purple-950 scale-105'
                : 'border-transparent text-purple-600/70 hover:text-purple-950'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>{t('tabPayments')}</span>
          </button>
          <button
            onClick={() => setActiveTab('terms')}
            className={`flex-1 py-3 px-2 text-xs sm:text-sm font-bold border-b-2 transition-all flex items-center justify-center space-x-1.5 bg-transparent ${
              activeTab === 'terms'
                ? 'border-purple-600 text-purple-950 scale-105'
                : 'border-transparent text-purple-600/70 hover:text-purple-950'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>{t('tabTerms')}</span>
          </button>
        </div>

        {/* 3. 탭별 메인 컨텐츠 영역 */}
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="glass-card p-6 sm:p-8 rounded-3xl border border-purple-100/50 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6 border-b border-purple-200/50 pb-4">
                <h3 className="text-lg font-bold text-purple-950 font-serif flex items-center space-x-2">
                  <Compass className="w-5 h-5 text-purple-600 animate-pulse" />
                  <span>{t('historyTitle')}</span>
                </h3>
                <span className="text-purple-800 text-xs font-semibold bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                  {t('historyCountLabel', { count: history.length })}
                </span>
              </div>

              {history.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <div className="text-4xl text-purple-400/50 animate-bounce">🔮</div>
                  <p className="text-purple-800 text-sm">{t('noHistoryMessage')}</p>
                  <button 
                    onClick={() => navigate('/')}
                    className="mt-2 py-2.5 px-6 bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] hover:from-[#FF5252] hover:to-[#FF7A3B] text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-lg shadow-orange-500/10 border-0"
                  >
                    {t('startFirstConsulting')}
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-purple-100/50 text-start">
                  {history.map((record, index) => (
                    <motion.div 
                      key={record.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.05 }}
                      onClick={() => setSelectedHistory(record)}
                      className="py-4 flex justify-between items-center cursor-pointer hover:bg-purple-500/5 px-3 rounded-xl -mx-3 transition-colors"
                    >
                      <div className="flex-1 min-w-0 pr-4">
                        <div className="flex items-center space-x-2 text-purple-800 text-xs mb-1.5 font-mono">
                          <Calendar className="w-3.5 h-3.5 text-purple-600" />
                          <span>{formatDateTime(record.createdAt || record.date)}</span>
                          <span className="text-purple-300">•</span>
                          <span className="bg-purple-100/50 text-purple-800 px-1.5 py-0.5 rounded text-[10px]">
                            {t('cardsCountLabel', { count: record.selectedCards?.length || 0 })}
                          </span>
                          {record.isFollowUp && (
                            <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded text-[10px] font-bold">
                              {t('followUpLabel')}
                            </span>
                          )}
                        </div>
                        <h4 className="text-purple-950 font-bold text-sm sm:text-base truncate">
                          Q. {record.question}
                        </h4>
                        <p className="text-purple-800 text-xs mt-1 truncate font-light leading-relaxed">
                          {record.interpretation}
                        </p>
                      </div>
                      <div className="text-purple-600 flex items-center space-x-2">
                        {/* 선택된 카드 썸네일 미리보기 */}
                        <div className="hidden sm:flex -space-x-2 overflow-hidden mr-2">
                          {record.selectedCards?.map((card, i) => (
                            <img 
                              key={i}
                              src={card.frontImage} 
                              alt={card.name} 
                              className="inline-block h-8 w-6 rounded border border-purple-200/80 object-cover shadow"
                            />
                          ))}
                        </div>
                        <ChevronRight className="w-5 h-5 text-purple-400" />
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'profile' && (
            <motion.div
              key="profile-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="glass-card p-6 sm:p-8 rounded-3xl border border-purple-100/50 shadow-2xl text-start space-y-8"
            >
              {/* 닉네임 수정 폼 */}
              <div>
                <h3 className="text-lg font-bold text-purple-950 font-serif flex items-center space-x-2 border-b border-purple-200/50 pb-3 mb-5">
                  <Pencil className="w-4 h-4 text-purple-600" />
                  <span>{t('editNicknameTitle')}</span>
                </h3>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-purple-800 mb-1.5">{t('newNicknameLabel')}</label>
                    <div className="relative">
                      <User className="absolute left-3 top-3 w-4 h-4 text-purple-500" />
                      <input 
                        type="text" 
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={t('nicknamePlaceholder')}
                        className="pl-9 pr-4 py-2.5 w-full bg-white/60 border border-purple-200 rounded-xl text-purple-950 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500 transition-all"
                      />
                    </div>
                  </div>
                  
                  {profileSuccess && (
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center space-x-1.5 shadow-sm">
                      <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                      <span>{profileSuccess}</span>
                    </div>
                  )}

                  {profileError && (
                    <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center space-x-1.5 shadow-sm">
                      <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                      <span>{profileError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={profileLoading}
                    className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-xl transition-all shadow-md shadow-purple-600/10 text-xs sm:text-sm border-0"
                  >
                    {profileLoading ? '...' : t('editNicknameTitle')}
                  </button>
                </form>
              </div>

              {/* 비밀번호 보안 폼 */}
              <div className="pt-4 border-t border-purple-100/80">
                <h3 className="text-lg font-bold text-purple-950 font-serif flex items-center space-x-2 mb-3">
                  <Lock className="w-4 h-4 text-purple-600" />
                  <span>{t('passwordManageTitle')}</span>
                </h3>
                <p className="text-xs text-purple-800 leading-relaxed mb-4 whitespace-pre-line">
                  {t('passwordManageDesc')}
                </p>

                {pwdSuccess && (
                  <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center space-x-1.5 shadow-sm mb-4">
                    <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>{pwdSuccess}</span>
                  </div>
                )}

                {pwdError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center space-x-1.5 shadow-sm mb-4">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>{pwdError}</span>
                  </div>
                )}

                <button
                  onClick={handleSendResetEmail}
                  disabled={pwdLoading}
                  className="py-2.5 px-6 bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 font-bold rounded-xl transition-all text-xs flex items-center space-x-1.5 shadow-sm"
                >
                  <KeyRound className="w-3.5 h-3.5 text-purple-600" />
                  <span>{pwdLoading ? '...' : t('sendPwdResetBtn')}</span>
                </button>
              </div>

              {/* 회원 탈퇴 영역 */}
              <div className="pt-6 border-t border-purple-100/80">
                <h3 className="text-lg font-bold text-rose-950 font-serif flex items-center space-x-2 mb-3">
                  <AlertCircle className="w-4.5 h-4.5 text-rose-600" />
                  <span>회원 탈퇴</span>
                </h3>
                <p className="text-xs text-purple-800 leading-relaxed mb-4">
                  탈퇴 시 회원 정보, 구매하신 쿠폰 내역 및 상담 기록이 모두 파기되며 복구할 수 없습니다. 정말로 탈퇴하시겠습니까?
                </p>

                {withdrawalError && (
                  <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl flex items-center space-x-1.5 shadow-sm mb-4">
                    <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                    <span>{withdrawalError}</span>
                  </div>
                )}

                <button
                  onClick={() => setShowWithdrawModal(true)}
                  className="py-2.5 px-6 bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-200 font-bold rounded-xl transition-all text-xs flex items-center space-x-1.5 shadow-sm"
                >
                  <span>회원 탈퇴 신청</span>
                </button>
              </div>
            </motion.div>
          )}

          {activeTab === 'payments' && (
            <motion.div
              key="payments-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="glass-card p-6 sm:p-8 rounded-3xl border border-purple-100/50 shadow-2xl"
            >
              <h3 className="text-lg font-bold text-purple-950 font-serif flex items-center space-x-2 border-b border-purple-200/50 pb-4 mb-6 text-start">
                <CreditCard className="w-4 h-4 text-purple-600" />
                <span>{t('paymentHistoryTitle')}</span>
              </h3>

              {paymentsLoading ? (
                <div className="text-center py-16 space-y-2">
                  <div className="w-8 h-8 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  <p className="text-purple-800 text-xs font-medium">{t('paymentLoading')}</p>
                </div>
              ) : paymentsError ? (
                <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl text-center shadow-sm">
                  {paymentsError}
                </div>
              ) : payments.length === 0 ? (
                <div className="text-center py-16 space-y-4">
                  <div className="text-4xl text-purple-400/50">💳</div>
                  <p className="text-purple-800 text-sm">{t('noPaymentHistory')}</p>
                  <button 
                    onClick={() => navigate('/payment')}
                    className="mt-2 py-2.5 px-6 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-lg border-0"
                  >
                    {t('buyCouponBtn')}
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-start text-xs sm:text-sm text-purple-950 border-collapse">
                    <thead>
                      <tr className="border-b border-purple-200 text-purple-800 font-semibold">
                        <th className="py-3 px-2 text-start">{t('paymentTime')}</th>
                        <th className="py-3 px-2 text-start">{t('paymentItemName')}</th>
                        <th className="py-3 px-2 text-right">{t('paymentAmount')}</th>
                        <th className="py-3 px-2 text-center">{t('paymentStatus')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((pay) => (
                        <tr key={pay.id} className="border-b border-purple-100/50 hover:bg-purple-500/5 transition-colors">
                          <td className="py-4 px-2 text-start font-mono text-[10px] sm:text-xs">
                            {formatDateTime(pay.createdAt)}
                          </td>
                          <td className="py-4 px-2 text-start font-semibold">
                            {pay.planName}
                            {pay.isSimulated && (
                              <span className="ml-1.5 px-1.5 py-0.5 bg-amber-100 text-amber-800 rounded text-[9px] font-bold">
                                {t('simulatedBadge')}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-2 text-right font-bold text-purple-900 font-mono">
                            ₩{pay.amount?.toLocaleString()}
                          </td>
                          <td className="py-4 px-2 text-center">
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-semibold">
                              {t('paymentStatus')}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'terms' && (
            <motion.div
              key="terms-tab"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="glass-card p-6 sm:p-8 rounded-3xl border border-purple-100/50 shadow-2xl text-start space-y-8"
            >
              {/* 약관 바로가기 */}
              <div>
                <h3 className="text-lg font-bold text-purple-950 font-serif flex items-center space-x-2 border-b border-purple-200/50 pb-3 mb-5">
                  <FileText className="w-4.5 h-4.5 text-purple-600" />
                  <span>{t('tabTerms')}</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <a
                    href="/terms.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 bg-white/50 hover:bg-white/80 rounded-2xl border border-purple-200/40 shadow-sm transition-all no-underline text-purple-950 font-semibold group"
                  >
                    <span className="flex items-center space-x-2">
                      <ShieldCheck className="w-5 h-5 text-purple-600" />
                      <span>{t('viewTermsOfService')}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-purple-400 group-hover:translate-x-1 transition-transform" />
                  </a>
                  <a
                    href="/privacy.html"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between p-4 bg-white/50 hover:bg-white/80 rounded-2xl border border-purple-200/40 shadow-sm transition-all no-underline text-purple-950 font-semibold group"
                  >
                    <span className="flex items-center space-x-2">
                      <ShieldCheck className="w-5 h-5 text-purple-600" />
                      <span>{t('viewPrivacyPolicy')}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-purple-400 group-hover:translate-x-1 transition-transform" />
                  </a>
                </div>
              </div>

              {/* 사업자 정보 */}
              <div className="pt-6 border-t border-purple-100/80">
                <h3 className="text-base font-bold text-purple-950 mb-4 flex items-center space-x-2">
                  <Compass className="w-4.5 h-4.5 text-purple-600" />
                  <span>{language === 'ko' ? '사업자 정보 및 고객센터' : 'Business Information & Support'}</span>
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 bg-white/30 backdrop-blur-sm p-5 rounded-2xl border border-purple-200/40 shadow-inner">
                  <div className="flex flex-col">
                    <span className="text-[10px] sm:text-xs font-semibold text-purple-800/80 mb-1">{t('bizName')}</span>
                    <span className="text-sm font-bold text-purple-950">메디서브</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] sm:text-xs font-semibold text-purple-800/80 mb-1">{t('bizOwner')}</span>
                    <span className="text-sm font-bold text-purple-950">{t('bizOwnerValue')}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] sm:text-xs font-semibold text-purple-800/80 mb-1">{t('bizRegNo')}</span>
                    <span className="text-sm font-bold text-purple-950 font-mono">881-13-01669</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] sm:text-xs font-semibold text-purple-800/80 mb-1">{t('bizReportNo')}</span>
                    <span className="text-sm font-bold text-purple-950">{t('bizReportNoValue')}</span>
                  </div>
                  <div className="flex flex-col sm:col-span-2">
                    <span className="text-[10px] sm:text-xs font-semibold text-purple-800/80 mb-1">{t('bizContact')}</span>
                    <span className="text-sm font-bold text-purple-950 font-mono">korcat7@gmail.com</span>
                  </div>
                  <div className="flex flex-col sm:col-span-2">
                    <span className="text-[10px] sm:text-xs font-semibold text-purple-800/80 mb-1">{t('bizAddress')}</span>
                    <span className="text-sm font-bold text-purple-950">{t('bizAddressValue')}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 과거 상담 상세 이력 보기 모달 */}
      <AnimatePresence>
        {selectedHistory && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedHistory(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-md"
            ></motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-card max-w-2xl w-full rounded-3xl border border-purple-100 shadow-2xl z-10 overflow-hidden flex flex-col max-h-[85vh]"
            >
              {/* 모달 헤더 */}
              <div className="p-5 border-b border-purple-200/50 flex justify-between items-center bg-white/40">
                <div className="text-start">
                  <span className="text-[10px] sm:text-xs text-purple-800 font-mono flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-purple-600" />
                    {formatDateTime(selectedHistory.createdAt || selectedHistory.date)}
                  </span>
                  <h3 className="text-lg font-bold text-purple-950 mt-1 font-serif">{t('historyDetailTitle')}</h3>
                </div>
                <button 
                  onClick={() => setSelectedHistory(null)}
                  className="p-1.5 rounded-full hover:bg-purple-100 text-purple-800 hover:text-purple-950 transition-colors bg-transparent border-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* 모달 내용 바디 (스크롤 지원) */}
              <div className="p-6 overflow-y-auto space-y-6 flex-1 text-start bg-white/20">
                {/* 질문 정보 */}
                <div className="bg-purple-50/70 p-4.5 rounded-2xl border border-purple-200/50 shadow-sm">
                  <span className="block text-[10px] sm:text-xs font-semibold text-purple-800 mb-1.5">{t('detailDateLabel')}</span>
                  <p className="text-purple-950 text-base font-bold">" {selectedHistory.question} "</p>
                </div>

                {/* 뽑았던 타로 카드 정보 */}
                {selectedHistory.selectedCards && selectedHistory.selectedCards.length > 0 && (
                  <div>
                    <span className="block text-[10px] sm:text-xs font-semibold text-purple-800 mb-3">{t('detailCardsLabel')}</span>
                    <div className="flex flex-wrap gap-4 justify-center sm:justify-start">
                      {selectedHistory.selectedCards.map((card, i) => (
                        <div key={i} className="flex flex-col items-center">
                          <motion.div 
                            whileHover={{ scale: 1.05 }}
                            className="relative w-20 h-28 rounded-xl overflow-hidden border border-purple-200 shadow-md"
                          >
                            <img 
                              src={card.frontImage} 
                              alt={card.name} 
                              className="w-full h-full object-cover"
                            />
                          </motion.div>
                          <span className="text-[10px] sm:text-xs text-purple-900 font-semibold mt-1.5 text-center max-w-[80px] truncate">
                            {card.name}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* AI 타로 해석 결과 */}
                <div>
                  <span className="block text-[10px] sm:text-xs font-semibold text-purple-800 mb-2">{t('detailReadingLabel')}</span>
                  <div className="bg-purple-50/40 p-5 rounded-2xl border border-purple-100 text-purple-950 text-sm sm:text-base leading-relaxed whitespace-pre-line font-light shadow-sm">
                    {selectedHistory.interpretation}
                  </div>
                </div>
              </div>

              {/* 모달 푸터 */}
              <div className="p-4 border-t border-purple-200/50 bg-purple-50/50 flex justify-end">
                <button 
                  onClick={() => setSelectedHistory(null)}
                  className="py-2.5 px-6 bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] hover:from-[#FF5252] hover:to-[#FF7A3B] text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md border-0"
                >
                  확인
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 안심 서비스 푸터 문구 */}
      <div className="flex items-center justify-center space-x-2 text-xs text-purple-400/80 mt-12 mb-8">
        <ShieldCheck className="w-4 h-4 text-purple-400" />
        <span>개인 정보와 상담 기록은 암호화되어 안전하게 보호됩니다.</span>
      </div>

      {/* 회원 탈퇴 최종 확인 모달 */}
      <AnimatePresence>
        {showWithdrawModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowWithdrawModal(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-md"
            ></motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-card max-w-md w-full rounded-3xl border border-rose-100 shadow-2xl z-10 overflow-hidden flex flex-col p-6 text-start"
            >
              <h3 className="text-lg font-bold text-rose-950 font-serif mb-2 flex items-center gap-1.5">
                <AlertCircle className="w-5 h-5 text-rose-600 animate-pulse" />
                <span>회원 탈퇴 최종 확인</span>
              </h3>
              <p className="text-purple-800 text-xs sm:text-sm leading-relaxed mb-6">
                정말로 탈퇴하시겠습니까? 탈퇴 완료 즉시 모든 서비스 이용 권한이 소멸되며 기존 결제 내역 및 보관 중인 상담 이력은 더 이상 확인하거나 복구하실 수 없습니다.
              </p>
              
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setShowWithdrawModal(false)}
                  className="py-2 px-4 bg-purple-50 hover:bg-purple-100 text-purple-950 font-bold rounded-xl text-xs border border-purple-200"
                >
                  취소
                </button>
                <button
                  onClick={handleWithdrawSubmit}
                  disabled={withdrawalLoading}
                  className="py-2 px-4 bg-gradient-to-r from-rose-500 to-red-650 hover:from-rose-600 hover:to-red-750 text-white font-bold rounded-xl text-xs border-0 shadow-md transition-all"
                >
                  {withdrawalLoading ? "탈퇴 처리 중..." : "확인 및 탈퇴"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
