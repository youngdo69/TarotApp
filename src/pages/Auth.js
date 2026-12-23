import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, UserPlus, LogIn, Sparkles, HelpCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export default function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [isResetPassword, setIsResetPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(false);
  
  const { login, signup, sendPasswordReset } = useAuth();
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberEmail(true);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!email) {
      setError(t('emailRequired'));
      return;
    }

    // 1. 비밀번호 재설정 모드 처리
    if (isResetPassword) {
      const res = await sendPasswordReset(email);
      if (res.success) {
        setSuccessMsg(t('resetLinkSent'));
      } else {
        setError(res.message);
      }
      return;
    }

    if (!password) {
      setError(t('passwordRequired'));
      return;
    }

    if (!isLogin && password !== confirmPassword) {
      setError(t('passwordMismatch'));
      return;
    }

    // 2. 로그인 모드 처리
    if (isLogin) {
      const res = await login(email, password);
      if (res.success) {
        if (rememberEmail) {
          localStorage.setItem('rememberedEmail', email);
        } else {
          localStorage.removeItem('rememberedEmail');
        }
        setSuccessMsg(t('loginSuccess'));
        setTimeout(() => {
          navigate('/dashboard');
        }, 1000);
      } else {
        setError(res.message);
      }
    } else {
      // 3. 회원가입 모드 처리
      const defaultDisplayName = email.split('@')[0];
      const res = await signup(email, password, defaultDisplayName);
      if (res.success) {
        if (res.emailVerificationSent) {
          setSuccessMsg(t('signupSuccessVerification'));
        } else {
          setSuccessMsg(`회원가입은 완료되었으나 인증 이메일 전송에 실패했습니다: ${res.verificationError}. 스팸메일함을 확인해 주시거나 로그인 후 [인증 메일 재전송]을 시도해 주세요.`);
        }
        setTimeout(() => {
          setIsLogin(true);
          setSuccessMsg('');
          setPassword('');
          setConfirmPassword('');
        }, 8000);
      } else {
        setError(res.message);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-visible bg-radial-cosmic">
      {/* 귀여운 아기 천사 이미지 배치 - 중앙 상단 정렬 및 엇박자 애니메이션 */}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 flex space-x-8 md:space-x-16 pointer-events-none z-10">
        <div className="w-16 h-16 md:w-24 md:h-24 animate-angel-1">
          <img src="/images/cute-angel-1.png" className="angel-avatar w-full h-full object-contain" alt="Angel 1" />
        </div>
        <div className="w-16 h-16 md:w-24 md:h-24 animate-angel-2">
          <img src="/images/cute-angel-2.png" className="angel-avatar w-full h-full object-contain" alt="Angel 2" />
        </div>
      </div>

      {/* 우주의 반짝이는 효과 장식용 */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-200 rounded-full filter blur-3xl opacity-30 animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-200 rounded-full filter blur-3xl opacity-30 animate-pulse delay-1000"></div>

      <motion.div 
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="w-full max-w-md z-10"
      >
        <div className="text-center mb-8">
          <motion.div 
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
            className="inline-block p-3 rounded-full bg-purple-500/10 border border-purple-500/20 mb-3 text-gold-300"
          >
            <Sparkles className="w-8 h-8 text-amber-600 animate-pulse" />
          </motion.div>
          <h2 className="text-3xl font-extrabold text-purple-950 tracking-wider font-serif">
            {t('siteTitle')}
          </h2>
          <p className="text-purple-800 mt-2 text-sm">
            {isResetPassword 
              ? t('enterEmailReset')
              : isLogin 
              ? t('openDestinyLogin')
              : t('openDestinySignup')}
          </p>
        </div>

        <div className="glass-card p-8 rounded-2xl border border-purple-100 shadow-2xl relative">
          <AnimatePresence mode='wait'>
            <motion.form 
              key={isResetPassword ? 'reset' : isLogin ? 'login' : 'signup'}
              initial={{ opacity: 0, x: isLogin ? -20 : 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: isLogin ? 20 : -20 }}
              transition={{ duration: 0.3 }}
              onSubmit={handleSubmit}
              className="space-y-6"
            >
              {/* 이메일 주소 입력 필드 (공통) */}
              <div>
                <label className="block text-xs font-semibold text-purple-900 uppercase tracking-wider mb-2 text-left">{t('emailAddress')}</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3.5 h-5 w-5 text-purple-600" />
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your-destiny@example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-lg text-slate-800 placeholder-purple-400/80 glass-input transition-all text-sm"
                  />
                </div>
                {isLogin && (
                  <div className="flex items-center mt-2 pl-0.5">
                    <input
                      id="rememberEmail"
                      type="checkbox"
                      checked={rememberEmail}
                      onChange={(e) => setRememberEmail(e.target.checked)}
                      className="w-4 h-4 text-purple-600 border-purple-300 rounded focus:ring-purple-500 cursor-pointer"
                    />
                    <label htmlFor="rememberEmail" className="ml-2 text-xs text-purple-900 font-semibold cursor-pointer select-none">
                      {t('rememberEmail')}
                    </label>
                  </div>
                )}
              </div>

              {/* 비밀번호 입력 필드 (로그인, 회원가입 모드 전용) */}
              {!isResetPassword && (
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-xs font-semibold text-purple-900 uppercase tracking-wider pl-0.5">{t('password')}</label>
                    {isLogin && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsResetPassword(true);
                          setError('');
                          setSuccessMsg('');
                        }}
                        className="text-[11px] text-[#FF6B6B] hover:text-[#FF5252] font-semibold transition-colors bg-transparent border-0 focus:outline-none"
                      >
                        {t('forgotPassword')}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3.5 h-5 w-5 text-purple-600" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-12 py-3 rounded-lg text-slate-800 placeholder-purple-400/80 glass-input transition-all text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-3.5 text-purple-600 hover:text-purple-800 bg-transparent border-0 focus:outline-none cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              )}

              {/* 비밀번호 확인 필드 (회원가입 모드 전용) */}
              {!isResetPassword && !isLogin && (
                <div>
                  <label className="block text-xs font-semibold text-purple-900 uppercase tracking-wider mb-2 text-left">{t('confirmPasswordLabel')}</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3.5 h-5 w-5 text-purple-600" />
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-12 py-3 rounded-lg text-slate-800 placeholder-purple-400/80 glass-input transition-all text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-3.5 text-purple-600 hover:text-purple-800 bg-transparent border-0 focus:outline-none cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              )}

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-rose-100 border border-rose-200 rounded-lg text-rose-700 text-xs text-center"
                >
                  {error}
                </motion.div>
              )}

              {successMsg && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-3 bg-emerald-100 border border-emerald-200 rounded-lg text-emerald-700 text-xs text-center"
                >
                  {successMsg}
                </motion.div>
              )}

              {/* 제출 버튼 */}
              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] hover:from-[#FF5252] hover:to-[#FF7A3B] text-white font-bold rounded-lg shadow-lg shadow-[#FF6B6B]/20 transition-all flex items-center justify-center space-x-2 text-sm border-0"
              >
                {isResetPassword ? (
                  <>
                    <HelpCircle className="w-4 h-4" />
                    <span>{t('sendResetEmailBtn')}</span>
                  </>
                ) : isLogin ? (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>{t('loginBtn')}</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>{t('signupBtn')}</span>
                  </>
                )}
              </button>
            </motion.form>
          </AnimatePresence>

          {/* 로그인/가입/재설정 하단 제어 버튼 */}
          <div className="mt-6 pt-6 border-t border-purple-100 text-center">
            {isResetPassword ? (
              <button
                onClick={() => {
                  setIsResetPassword(false);
                  setIsLogin(true);
                  setError('');
                  setSuccessMsg('');
                }}
                className="text-xs text-purple-750 hover:text-purple-900 font-semibold transition-colors bg-transparent border-0 flex items-center justify-center mx-auto space-x-1 focus:outline-none"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('backToLogin')}</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError('');
                  setSuccessMsg('');
                }}
                className="text-xs text-[#FF6B6B] hover:text-[#FF5252] font-semibold transition-colors bg-transparent border-0 focus:outline-none"
              >
                {isLogin ? t('noAccountSignup') : t('hasAccountLogin')}
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
