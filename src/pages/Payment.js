import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CreditCard, ShieldCheck, AlertCircle, Check, Coins } from 'lucide-react';
import { verifyPaymentAPI } from '../firebase';
import { useLanguage } from '../context/LanguageContext';

export default function Payment() {
  const { user, claimFreeCoupon } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activePlanId, setActivePlanId] = useState(null); // 로딩 중인 특정 플랜 ID 기록
  const [sdkReady, setSdkReady] = useState(false);
  const { language, t } = useLanguage();

  useEffect(() => {
    // 0. 모바일 PG 결제 리다이렉트 복귀 검증 처리
    const queryParams = new URLSearchParams(window.location.search);
    const redirectedPaymentId = queryParams.get('payment_id') || queryParams.get('paymentId');
    const redirectedPlanId = queryParams.get('plan_id') || queryParams.get('planId');

    if (redirectedPaymentId && user) {
      setLoading(true);
      verifyPaymentAPI({ imp_uid: redirectedPaymentId, planId: redirectedPlanId, locale: language })
        .then((res) => {
          setLoading(false);
          if (res.data && res.data.success) {
            alert(language === 'ko' ? "💳 [결제 완료] 상담 쿠폰 구매가 정상 처리되었습니다!" : "💳 Payment completed successfully!");
            navigate('/dashboard');
          } else {
            setError(t('errorPaymentVerifyFail'));
          }
        })
        .catch((err) => {
          setLoading(false);
          console.error("Mobile payment verification error:", err);
        });
    }

    // 1. 이미 글로벌 객체가 있으면 바로 준비 완료
    if (window.PortOne) {
      setSdkReady(true);
      return;
    }

    // 2. 이미 로드 중인 스크립트가 있는 경우 폴링 감지 및 이벤트 리스너 병행
    const existingScript = document.querySelector('script[src="https://cdn.portone.io/v2/browser-sdk.js"]');
    
    const checkInterval = setInterval(() => {
      if (window.PortOne) {
        setSdkReady(true);
        clearInterval(checkInterval);
      }
    }, 100);

    const timeout = setTimeout(() => {
      clearInterval(checkInterval);
    }, 5000);

    if (existingScript) {
      const handleLoad = () => {
        setSdkReady(true);
        clearInterval(checkInterval);
      };
      existingScript.addEventListener('load', handleLoad);
      return () => {
        existingScript.removeEventListener('load', handleLoad);
        clearInterval(checkInterval);
        clearTimeout(timeout);
      };
    }

    // 3. 스크립트가 없으면 동적 로드
    const script = document.createElement('script');
    script.src = 'https://cdn.portone.io/v2/browser-sdk.js';
    script.async = true;
    script.onload = () => {
      setSdkReady(true);
      clearInterval(checkInterval);
    };
    script.onerror = () => {
      setError(t('errorSdkLoad'));
      clearInterval(checkInterval);
    };
    document.head.appendChild(script);

    return () => {
      clearInterval(checkInterval);
      clearTimeout(timeout);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const paymentPlans = [
    {
      id: 'free_1',
      name: t('freeTrialName'),
      price: 0,
      originalPrice: 1000,
      description: t('freeTrialDesc'),
      badge: t('freeTrialBadge'),
      actionType: 'free'
    },
    {
      id: 'coupon_1',
      name: t('coupon1Name'),
      price: 1000,
      originalPrice: 1000,
      description: t('coupon1Desc'),
      badge: t('coupon1Badge'),
      actionType: 'coupon',
      count: 1
    },
    {
      id: 'coupon_5',
      name: t('coupon5Name'),
      price: 3000,
      originalPrice: 5000,
      description: t('coupon5Desc'),
      badge: t('coupon5Badge'),
      actionType: 'coupon',
      count: 5
    },
    {
      id: 'coupon_10',
      name: t('coupon10Name'),
      price: 5000,
      originalPrice: 10000,
      description: t('coupon10Desc'),
      badge: t('coupon10Badge'),
      actionType: 'coupon',
      count: 10
    },
    {
      id: 'monthly_sub',
      name: t('monthlySubName'),
      price: 20000,
      originalPrice: 20000,
      description: t('monthlySubDesc'),
      badge: t('monthlySubBadge'),
      actionType: 'subscription'
    }
  ];

  // 실제 결제 요청 실행 (PortOne V2 SDK 연동)
  const handlePayment = async (plan) => {
    if (!user) {
      setError(t('errorLoginRequired'));
      navigate('/auth');
      return;
    }

    if (user && !user.emailVerified && user.role !== 'admin') {
      setError(t('errorEmailVerificationRequired'));
      return;
    }

    if (plan.actionType === 'free') {
      handleFreeCouponClaim();
      return;
    }

    const { PortOne } = window;
    if (!PortOne || !sdkReady) {
      setError(t('errorPaymentModuleReady'));
      return;
    }

    setLoading(true);
    setActivePlanId(plan.id);
    setError('');

    try {
      const paymentId = `payment_${plan.id}_${Date.now()}`;
      const redirectUrl = `${window.location.origin}/payment?payment_id=${paymentId}&plan_id=${plan.id}`;
      
      const response = await PortOne.requestPayment({
        storeId: 'store-83872a98-deec-4dc6-add9-ac2ca204b3a6',
        channelKey: 'channel-key-67f20025-974c-4835-a1e0-91d852780a6e',
        paymentId: paymentId,
        orderName: `${language === 'en' ? 'Mystical Tarot Angel' : '신비로운 타로 천사'} ${plan.name}`,
        totalAmount: plan.price,
        currency: 'CURRENCY_KRW',
        payMethod: 'CARD',
        redirectUrl: redirectUrl,
        customer: {
          customerId: user.uid,
          email: user.email,
          fullName: user.displayName || 'Tarot User',
          phoneNumber: user.phoneNumber || '010-0000-0000',
        },
      });

      if (response.code) {
        throw new Error(response.message || 'Payment failed');
      }

      // Cloud Functions 결제 검증 호출
      const res = await verifyPaymentAPI({ imp_uid: paymentId, planId: plan.id, locale: language });
      setLoading(false);
      setActivePlanId(null);
      
      if (res.data && res.data.success) {
        alert(t('errorPaymentSuccess', { name: plan.name }));
        navigate('/dashboard');
      } else {
        setError(t('errorPaymentVerifyFail'));
      }
    } catch (err) {
      setLoading(false);
      setActivePlanId(null);
      setError(`${language === 'en' ? 'Payment error' : '결제 오류'}: ${err.message}`);
    }
  };

  // 1회 무료 쿠폰 발급 핸들러
  const handleFreeCouponClaim = async () => {
    if (user && !user.emailVerified && user.role !== 'admin') {
      setError(t('errorEmailVerificationRequired'));
      return;
    }

    if (user?.usedFreeCoupon) {
      setError(language === 'en' ? 'You have already claimed the free coupon.' : '이미 1회 무료 쿠폰을 발급받으셨습니다.');
      return;
    }

    setLoading(true);
    setActivePlanId('free_1');
    try {
      const res = await claimFreeCoupon();
      setLoading(false);
      setActivePlanId(null);
      if (res.success) {
        alert(language === 'en' ? '🎉 [Claimed] 1-time free trial coupon has been successfully credited!' : '🎉 [발급 완료] 1회 무료 체험 쿠폰이 성공적으로 지급되었습니다! 대시보드에서 확인해 보세요.');
        navigate('/dashboard');
      } else {
        setError(res.message || (language === 'en' ? 'Error claiming coupon.' : '무료 쿠폰 지급 중 오류가 발생했습니다.'));
      }
    } catch (err) {
      setLoading(false);
      setActivePlanId(null);
      setError(err.message || (language === 'en' ? 'Error claiming coupon.' : '무료 쿠폰 지급 중 오류가 발생했습니다.'));
    }
  };


  const isPremium = user?.role === 'premium';
  const couponCount = user?.couponCount || 0;

  return (
    <div className="min-h-screen py-24 px-4 sm:px-6 lg:px-8 relative overflow-visible bg-radial-cosmic flex flex-col justify-center items-center">
      {/* 우주의 반짝이는 효과 장식용 */}
      <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-purple-200 rounded-full filter blur-3xl opacity-25 animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-indigo-200 rounded-full filter blur-3xl opacity-25 animate-pulse delay-1000"></div>

      <div className="max-w-5xl w-full z-10 relative">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-10"
        >
          <h2 className="text-3xl sm:text-4xl font-extrabold text-purple-950 tracking-wider font-serif">{t('paymentHeader')}</h2>
          <p className="text-purple-800 mt-2 text-sm sm:text-base">{t('paymentSub')}</p>
          
          {user && (
            <div className="mt-4 inline-flex items-center space-x-4 bg-white/60 backdrop-blur-md py-2 px-5 rounded-full border border-purple-200/50 shadow-sm text-xs sm:text-sm">
              <span className="text-purple-950 font-medium">{t('currentBalanceLabel')}</span>
              {isPremium ? (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gradient-to-r from-amber-400 to-amber-600 text-purple-950 shadow-sm">
                  {t('vipUnlimitedStatus')}
                </span>
              ) : (
                <span className="text-purple-950 font-bold flex items-center">
                  <Coins className="w-4 h-4 text-purple-700 mr-1" />
                  {t('consultingCountStatus', { count: couponCount })}
                </span>
              )}
            </div>
          )}
        </motion.div>

        {error && (
          <div className="max-w-md mx-auto mb-6 p-4 bg-rose-100 border border-rose-200 rounded-xl text-rose-700 text-sm flex items-center space-x-2 text-start shadow-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* 4대 플랜 요금제 카드 그리드 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {paymentPlans.map((plan, index) => {
            const isFreeCouponUsed = plan.id === 'free_1' && user?.usedFreeCoupon;
            const isLoadingThis = loading && activePlanId === plan.id;

            return (
              <motion.div 
                key={plan.id}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                className={`glass-card rounded-2xl border ${
                  plan.actionType === 'subscription' 
                    ? 'border-amber-400/60 ring-2 ring-amber-400/20' 
                    : 'border-purple-100'
                } shadow-xl overflow-hidden flex flex-col justify-between p-6 relative bg-white/70 hover:shadow-2xl hover:scale-[1.02] transition-all`}
              >
                {/* 인기/추천 뱃지 */}
                <span className={`absolute top-4 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  plan.actionType === 'subscription'
                    ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-white'
                    : plan.actionType === 'free'
                    ? 'bg-purple-100 text-purple-800'
                    : 'bg-orange-100 text-orange-800'
                }`}>
                  {plan.badge}
                </span>

                {/* 상품 정보 */}
                <div className="mt-3">
                  <h3 className="text-lg font-bold text-purple-950 font-serif mb-2">{plan.name}</h3>
                  <p className="text-purple-800 text-xs min-h-[40px] leading-relaxed mb-4">{plan.description}</p>
                  
                  {/* 가격 */}
                  <div className="mb-6 flex flex-col">
                    {plan.price !== plan.originalPrice && (
                      <span className="text-xs text-purple-400 line-through">
                        ₩{plan.originalPrice.toLocaleString()}
                      </span>
                    )}
                    <div className="flex items-baseline text-purple-950">
                      <span className="text-xl font-bold">₩</span>
                      <span className="text-3xl font-extrabold tracking-tight">
                        {plan.price.toLocaleString()}
                      </span>
                      <span className="ml-1 text-purple-600 text-xs font-semibold">
                        {plan.actionType === 'subscription' ? t('perMonth') : t('perPackage')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* 혜택 목록 */}
                <div className="border-t border-purple-100 pt-4 mb-6">
                  <ul className="space-y-2 text-start text-xs text-purple-950">
                    <li className="flex items-center space-x-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span>
                        {plan.actionType === 'subscription' 
                          ? t('benefitUnlimited') 
                          : t('benefitCouponCharge', { count: plan.count || 1 })}
                      </span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span>{t('benefitHistorySave')}</span>
                    </li>
                    <li className="flex items-center space-x-2">
                      <Check className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                      <span>{t('benefitAiTarotReading')}</span>
                    </li>
                  </ul>
                </div>

                {/* 하단 결제 버튼 */}
                <div className="space-y-2 mt-auto">
                  <button
                    onClick={() => handlePayment(plan)}
                    disabled={loading || isFreeCouponUsed || (!sdkReady && plan.actionType !== 'free')}
                    className={`w-full py-3 ${
                      isFreeCouponUsed
                        ? 'bg-purple-100 text-purple-400 cursor-not-allowed'
                        : !sdkReady && plan.actionType !== 'free'
                        ? 'bg-purple-100 text-purple-400 cursor-wait'
                        : plan.actionType === 'subscription'
                        ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white'
                        : 'bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] hover:from-[#FF5252] hover:to-[#FF7A3B] text-white'
                    } font-bold rounded-xl shadow-md transition-all flex items-center justify-center space-x-1.5 text-xs border-0`}
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>
                      {isLoadingThis 
                        ? '...' 
                        : isFreeCouponUsed 
                        ? t('btnClaimedComplete') 
                        : plan.price === 0 
                        ? t('btnFreeCouponClaim') 
                        : t('btnPaymentSubmit')}
                    </span>
                  </button>

                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="flex items-center justify-center space-x-2 text-xs text-purple-400/80 mt-10">
          <ShieldCheck className="w-4 h-4" />
          <span>{t('securityFooterPayment')}</span>
        </div>
      </div>
    </div>
  );
}
