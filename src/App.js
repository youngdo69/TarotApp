import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import MyTarot from './MyTarot_1';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Payment from './pages/Payment';
import CardsInfo from './pages/CardsInfo';
import CardsGallery from './pages/CardsGallery';
import Admin from './pages/Admin';
import { Compass, Sparkles, LogOut, LogIn, ClipboardList, BookOpen, Coins, X, AlertCircle, ShieldAlert, Menu, Globe } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from './context/LanguageContext';

function Navigation() {
  const { user, logout, checkEmailVerification, resendVerificationEmail } = useAuth();
  const navigate = useNavigate();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false); // 모바일 메뉴 토글 상태
  const { language, setLanguage, t } = useLanguage();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/auth');
  };

  const handlePaymentClick = (e) => {
    e.preventDefault();
    setMenuOpen(false);
    if (user) {
      navigate('/payment');
    } else {
      setShowLoginModal(true);
    }
  };

  const handleCheckVerification = async () => {
    const res = await checkEmailVerification();
    if (res.success) {
      if (res.emailVerified) {
        alert(language === 'ko' ? "🎉 이메일 인증이 완료되었습니다! 반갑습니다." : "🎉 Email verification successful! Welcome.");
      } else {
        alert(language === 'ko' ? "아직 이메일 인증 링크가 클릭되지 않았습니다. 메일함을 다시 확인해 주세요." : "Verification link has not been clicked yet.");
      }
    } else {
      alert(res.message);
    }
  };

  const handleResendVerification = async () => {
    const res = await resendVerificationEmail();
    alert(res.message);
  };

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-50 flex flex-col">
        {/* 이메일 미인증 경고 배너 */}
        {user && !user.emailVerified && user.role !== 'admin' && (
          <div className="w-full bg-gradient-to-r from-purple-900 via-rose-600 to-purple-900 text-white py-2 px-3 sm:px-4 text-center text-xs md:text-sm font-medium flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 shadow-lg border-b border-purple-400/30 z-50">
            <span className="leading-snug text-center sm:text-left font-sans">{t('emailVerificationBanner')}</span>
            <div className="flex items-center space-x-2 flex-shrink-0">
              <button 
                onClick={handleCheckVerification}
                className="bg-amber-400 hover:bg-amber-300 text-purple-950 px-3 py-1.5 rounded-lg font-bold shadow-md transition-all border-0 text-xs whitespace-nowrap cursor-pointer flex-shrink-0"
              >
                {t('btnCheckVerification')}
              </button>
              <button 
                onClick={handleResendVerification}
                className="bg-white/20 hover:bg-white/30 text-white px-3 py-1.5 rounded-lg font-semibold shadow-sm transition-all border border-white/40 text-xs whitespace-nowrap cursor-pointer flex-shrink-0"
              >
                {t('btnResendVerification')}
              </button>
            </div>
          </div>
        )}

        <nav className="glass-nav py-3 px-4 sm:px-6 flex justify-between items-center shadow-lg relative">
          <Link to="/" onClick={() => setMenuOpen(false)} className="flex items-center space-x-2 text-purple-950 hover:text-purple-700 transition-colors no-underline">
            <Compass className="w-5 h-5 sm:w-6 sm:h-6 text-amber-600 animate-spin-slow" />
            <span className="font-bold text-sm sm:text-base md:text-lg tracking-wider whitespace-nowrap">{t('siteTitle')}</span>
          </Link>

        {/* 메뉴바 영역 */}
        <div className="flex items-center space-x-3 sm:space-x-4 md:space-x-6">
          {/* 데스크톱 메뉴바 (xl 이상 노출) */}
          <div className="hidden xl:flex items-center space-x-6">
            <Link to="/cards" className="text-purple-900 hover:text-purple-700 transition-colors text-sm font-semibold no-underline flex items-center space-x-1">
              <BookOpen className="w-4 h-4 mr-1 text-purple-700" />
              <span>{t('viewCards')}</span>
            </Link>

            {/* 상담료 메뉴 추가 */}
            <a 
              href="/payment" 
              onClick={handlePaymentClick}
              className="text-purple-900 hover:text-purple-700 transition-colors text-sm font-semibold no-underline flex items-center space-x-1 cursor-pointer"
            >
              <Coins className="w-4 h-4 mr-1 text-purple-700" />
              <span>{t('consultingFee')}</span>
            </a>

            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link to="/admin" className="text-purple-900 hover:text-purple-700 transition-colors text-sm font-semibold no-underline flex items-center space-x-1">
                    <ShieldAlert className="w-4 h-4 mr-1 text-purple-700" />
                    <span>{t('adminPage')}</span>
                  </Link>
                )}
                <Link to="/dashboard" className="text-purple-900 hover:text-purple-700 transition-colors text-sm font-semibold no-underline flex items-center space-x-1">
                  <ClipboardList className="w-4 h-4 mr-1 text-purple-700" />
                  <span>{t('myPage')}</span>
                </Link>
                <button 
                  onClick={handleLogout}
                  className="text-purple-900 hover:text-rose-600 transition-colors text-sm font-semibold flex items-center space-x-1 bg-transparent border-0"
                >
                  <LogOut className="w-4 h-4 mr-1 text-purple-700" />
                  <span>{t('logout')}</span>
                </button>
              </>
            ) : (
              <Link to="/auth" className="text-purple-900 hover:text-purple-700 transition-colors text-sm font-semibold no-underline flex items-center space-x-1">
                <LogIn className="w-4 h-4 mr-1 text-purple-700" />
                <span>{t('loginRegister')}</span>
              </Link>
            )}
          </div>

          {/* 언어 선택 옵션 - 모바일/데스크톱 모두 노출 */}
          <button
            onClick={() => setLanguage(language === 'ko' ? 'en' : 'ko')}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1px solid #c084fc',
              color: '#581c87',
              backgroundColor: '#ffffff',
              fontSize: '12px',
              fontWeight: 'bold',
              display: 'inline-flex',
              alignItems: 'center',
              cursor: 'pointer',
              zIndex: 999,
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }}
          >
            <Globe style={{ width: '14px', height: '14px', marginRight: '4px', color: '#7e22ce' }} />
            <span>{language === 'ko' ? 'English' : '한국어'}</span>
          </button>
          
          {/* 타로 상담 시작 퀵링크 버튼 - 데스크톱만 노출 */}
          <div className="hidden xl:block">
            <Link 
              to="/" 
              className="py-2 px-4 bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] hover:from-[#FF5252] hover:to-[#FF7A3B] text-white font-bold rounded-lg shadow-md shadow-[#FF6B6B]/20 transition-all text-xs no-underline flex items-center space-x-1 btn-glow border-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('startReading')}</span>
            </Link>
          </div>

          {/* 모바일 햄버거 토글 버튼 (xl 미만 노출) */}
          <div className="flex xl:hidden items-center">
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-1.5 rounded-lg hover:bg-purple-100/50 text-purple-950 transition-colors bg-transparent border-0 focus:outline-none"
            >
              {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </nav>
    </div>

      {/* 모바일 드롭다운 메뉴 (xl 미만 노출) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
            className="xl:hidden fixed top-[56px] left-4 right-4 z-[49] glass-card border border-purple-100 shadow-2xl p-5 rounded-2xl flex flex-col space-y-4 text-start bg-white/95"
            style={{ zIndex: 49 }}
          >
            <Link 
              to="/cards" 
              onClick={() => setMenuOpen(false)}
              className="text-purple-950 hover:text-purple-700 font-semibold no-underline text-sm flex items-center space-x-2.5 py-1"
            >
              <BookOpen className="w-4.5 h-4.5 text-purple-700" />
              <span>{t('viewCards')}</span>
            </Link>

            <a 
              href="/payment" 
              onClick={handlePaymentClick}
              className="text-purple-950 hover:text-purple-700 font-semibold no-underline text-sm flex items-center space-x-2.5 py-1 cursor-pointer"
            >
              <Coins className="w-4.5 h-4.5 text-purple-700" />
              <span>{t('consultingFee')}</span>
            </a>

            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link 
                    to="/admin" 
                    onClick={() => setMenuOpen(false)}
                    className="text-purple-950 hover:text-purple-700 font-semibold no-underline text-sm flex items-center space-x-2.5 py-1"
                  >
                    <ShieldAlert className="w-4.5 h-4.5 text-purple-700" />
                    <span>{t('adminPage')}</span>
                  </Link>
                )}
                <Link 
                  to="/dashboard" 
                  onClick={() => setMenuOpen(false)}
                  className="text-purple-950 hover:text-purple-700 font-semibold no-underline text-sm flex items-center space-x-2.5 py-1"
                >
                  <ClipboardList className="w-4.5 h-4.5 text-purple-700" />
                  <span>{t('myPage')}</span>
                </Link>
                <button 
                  onClick={handleLogout}
                  className="text-purple-950 hover:text-rose-600 font-semibold flex items-center space-x-2.5 py-1 w-full bg-transparent border-0 text-start text-sm pl-0"
                >
                  <LogOut className="w-4.5 h-4.5 text-purple-700" />
                  <span>{t('logout')}</span>
                </button>
              </>
            ) : (
              <Link 
                to="/auth" 
                onClick={() => setMenuOpen(false)}
                className="text-purple-950 hover:text-purple-700 font-semibold no-underline text-sm flex items-center space-x-2.5 py-1"
              >
                <LogIn className="w-4.5 h-4.5 text-purple-700" />
                <span>{t('loginRegister')}</span>
              </Link>
            )}

            {/* 모바일 언어 선택 토글 */}
            <div className="border-t border-purple-100 pt-3 flex justify-between items-center text-sm">
              <span className="text-purple-950 font-semibold flex items-center space-x-1">
                <Globe className="w-4 h-4 text-purple-700" />
                <span>Language / 언어</span>
              </span>
              <button
                onClick={() => {
                  setLanguage(language === 'ko' ? 'en' : 'ko');
                  setMenuOpen(false);
                }}
                className="px-3 py-1 rounded-lg border border-purple-200 text-purple-900 hover:bg-purple-100 text-xs font-bold bg-white focus:outline-none"
              >
                {language === 'ko' ? 'English' : '한국어'}
              </button>
            </div>

            <div className="border-t border-purple-100 pt-3">
              <Link 
                to="/" 
                onClick={() => setMenuOpen(false)}
                className="py-2.5 px-4 bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] hover:from-[#FF5252] hover:to-[#FF7A3B] text-white font-bold rounded-xl shadow-md shadow-[#FF6B6B]/20 transition-all text-xs no-underline flex items-center justify-center space-x-1.5 btn-glow border-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{t('startReadingFull')}</span>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 로그인 제한 안내 커스텀 Glassmorphism 모달 */}
      <AnimatePresence>
        {showLoginModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* 배경 오버레이 */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowLoginModal(false)}
              className="absolute inset-0 bg-purple-950/20 backdrop-blur-md"
            ></motion.div>

            {/* 모달 본체 */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-card max-w-sm w-full p-6 rounded-2xl border border-purple-100 shadow-2xl z-10 relative overflow-hidden text-center"
            >
              {/* 상단 장식 닫기 버튼 */}
              <button 
                onClick={() => setShowLoginModal(false)}
                className="absolute top-4 right-4 p-1 rounded-full hover:bg-purple-100/50 text-purple-800 transition-colors bg-transparent border-0"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex flex-col items-center mt-3">
                <div className="p-3 bg-orange-100 border border-orange-300 rounded-full text-orange-600 mb-4 animate-bounce">
                  <AlertCircle className="w-8 h-8 animate-pulse" />
                </div>
                <h3 className="text-xl font-bold text-purple-950 mb-2 font-serif">{t('loginRequired')}</h3>
                <p className="text-purple-800 text-sm mb-6 leading-relaxed whitespace-pre-line">
                  {t('loginRequiredDesc')}
                </p>

                {/* 로그인 이동 버튼 */}
                <button
                  onClick={() => {
                    setShowLoginModal(false);
                    navigate('/auth');
                  }}
                  className="w-full py-3 bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] hover:from-[#FF5252] hover:to-[#FF7A3B] text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 border-0 transition-all text-sm"
                >
                  {t('goToLogin')}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App min-h-screen text-[#e2d5f0]">
          <Navigation />
          <Routes>
            <Route path="/" element={<MyTarot />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/payment" element={<Payment />} />
            <Route path="/cards" element={<CardsInfo />} />
            <Route path="/cards/gallery" element={<CardsGallery />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
