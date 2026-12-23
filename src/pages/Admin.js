import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Users, MessageSquare, CreditCard, Award, Search, Calendar, RefreshCw, 
  LogOut, ShieldAlert, Sparkles, Filter, ChevronRight, BookOpen, AlertCircle, LayoutDashboard,
  Eye, EyeOff
} from 'lucide-react';
import { db, deleteUserByAdminAPI } from '../firebase';
import { collection, getDocs, doc, setDoc, writeBatch } from 'firebase/firestore';

const CARD_MAP = {
  1: { name: '바보 (The Fool)', image: '/images/tarot-front-1.jpg' },
  2: { name: '마법사 (The Magician)', image: '/images/tarot-front-2.jpg' },
  3: { name: '여사제 (The High Priestess)', image: '/images/tarot-front-3.jpg' },
  4: { name: '여황제 (The Empress)', image: '/images/tarot-front-4.jpg' },
  5: { name: '황제 (The Emperor)', image: '/images/tarot-front-5.jpg' },
  6: { name: '교황 (The Hierophant)', image: '/images/tarot-front-6.jpg' },
  7: { name: '연인 (The Lovers)', image: '/images/tarot-front-7.jpg' },
  8: { name: '전차 (The Chariot)', image: '/images/tarot-front-8.jpg' },
  9: { name: '힘 (Strength)', image: '/images/tarot-front-9.jpg' },
  10: { name: '은둔자 (The Hermit)', image: '/images/tarot-front-10.jpg' },
  13: { name: '연인 (The Lovers)', image: '/images/tarot-front-13.jpg' },
  14: { name: '전차 (The Chariot)', image: '/images/tarot-front-14.jpg' },
  15: { name: '힘 (Strength)', image: '/images/tarot-front-15.jpg' },
  16: { name: '은둔자 (The Hermit)', image: '/images/tarot-front-16.jpg' },
  17: { name: '운명의 수레바퀴 (Wheel of Fortune)', image: '/images/tarot-front-17.jpg' },
  18: { name: '정의 (Justice)', image: '/images/tarot-front-18.jpg' },
  21: { name: '절제 (Temperance)', image: '/images/tarot-front-21.jpg' },
  22: { name: '세계 (The World)', image: '/images/tarot-front-22.jpg' },
  23: { name: '지팡이 에이스 (Ace of Wands)', image: '/images/tarot-front-23.jpg' },
  24: { name: '별 (The Star)', image: '/images/tarot-front-24.jpg' },
  25: { name: '달 (The Moon)', image: '/images/tarot-front-25.jpg' },
  26: { name: '태양 (The Sun)', image: '/images/tarot-front-26.jpg' }
};

export default function Admin() {
  const { user, login, logout } = useAuth();
  const navigate = useNavigate();

  // 로그인 관련 상태
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberEmail, setRememberEmail] = useState(false);

  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedAdminEmail');
    if (savedEmail) {
      setEmailInput(savedEmail);
      setRememberEmail(true);
    }
  }, []);

  // 탭 상태
  const [activeTab, setActiveTab] = useState('dashboard'); // dashboard, users, history, payments
  
  // 데이터 상태
  const [usersList, setUsersList] = useState([]);
  const [paymentsList, setPaymentsList] = useState([]);
  const [historyList, setHistoryList] = useState([]);

  // 검색 상태
  const [searchUserEmail, setSearchUserEmail] = useState('');
  const [searchHistoryKeyword, setSearchHistoryKeyword] = useState('');
  const [searchHistoryFilter, setSearchHistoryFilter] = useState('all'); // all, member, guest
  const [searchPaymentEmail, setSearchPaymentEmail] = useState('');

  // 강제 탈퇴 관련 상태 및 핸들러
  const [selectedForcedUser, setSelectedForcedUser] = useState(null);
  const [withdrawLoading, setWithdrawLoading] = useState(false);

  const handleForceWithdraw = async (targetUser) => {
    if (!targetUser || !targetUser.uid) return;
    setWithdrawLoading(true);
    try {
      const res = await deleteUserByAdminAPI({ uid: targetUser.uid });
      if (res.data && res.data.success) {
        alert(`회원 ${targetUser.email} 님이 강제 탈퇴 처리되었습니다.`);
        setSelectedForcedUser(null);
        await loadData(); // 목록 새로고침
      } else {
        alert(`강제 탈퇴 처리 실패: ${res.data?.error || "알 수 없는 오류"}`);
      }
    } catch (err) {
      console.error("강제 탈퇴 API 호출 중 에러:", err);
      alert(`강제 탈퇴 중 에러가 발생했습니다: ${err.message}`);
    } finally {
      setWithdrawLoading(false);
    }
  };

  // 차트 기간 탭 상태
  const [chartPeriod, setChartPeriod] = useState('weekly'); // weekly, monthly, yearly
  
  // 차트 호버 상태
  const [hoveredDataPoint, setHoveredDataPoint] = useState(null);

  // 더미 데이터 초기화 로직 (Firestore 업로드 구현)
  const initializeDummyData = async () => {
    const dummyUsers = [
      { uid: 'admin_uid', email: 'angeltarot@goodtarot.com', role: 'admin', couponCount: 9999, usedFreeCoupon: true, signupDate: '2026-01-10T12:00:00.000Z' },
      { uid: 'user1_uid', email: 'alice@example.com', role: 'premium', couponCount: 2, usedFreeCoupon: true, signupDate: '2026-04-15T09:30:00.000Z' },
      { uid: 'user2_uid', email: 'bob@gmail.com', role: 'free', couponCount: 3, usedFreeCoupon: true, signupDate: '2026-05-02T14:20:00.000Z' },
      { uid: 'user3_uid', email: 'cosmic_lover@naver.com', role: 'free', couponCount: 1, usedFreeCoupon: false, signupDate: '2026-05-18T18:45:00.000Z' },
      { uid: 'user4_uid', email: 'star_angel@daum.net', role: 'premium', couponCount: 2, usedFreeCoupon: true, signupDate: '2026-03-20T11:15:00.000Z' },
      { uid: 'user5_uid', email: 'tarot_master@gmail.com', role: 'free', couponCount: 0, usedFreeCoupon: true, signupDate: '2026-05-24T10:05:00.000Z' },
      { uid: 'user6_uid', email: 'user@example.com', role: 'free', couponCount: 0, usedFreeCoupon: false, signupDate: '2026-05-25T08:00:00.000Z' },
      { uid: 'user7_uid', email: 'premium@example.com', role: 'premium', couponCount: 0, usedFreeCoupon: false, signupDate: '2026-05-25T11:00:00.000Z' }
    ];

    const dummyPayments = [
      { id: 'pay_101', email: 'alice@example.com', uid: 'user1_uid', planName: '10회 할인 쿠폰', planId: 'coupon_10', amount: 5000, date: '2026-05-26T15:30:00.000Z', isSimulated: false },
      { id: 'pay_102', email: 'star_angel@daum.net', uid: 'user4_uid', planName: '월간 무제한 패스', planId: 'monthly_sub', amount: 20000, date: '2026-05-25T19:20:00.000Z', isSimulated: false },
      { id: 'pay_103', email: 'bob@gmail.com', uid: 'user2_uid', planName: '5회 할인 쿠폰', planId: 'coupon_5', amount: 3000, date: '2026-05-24T11:45:00.000Z', isSimulated: true },
      { id: 'pay_104', email: 'cosmic_lover@naver.com', uid: 'user3_uid', planName: '10회 할인 쿠폰', planId: 'coupon_10', amount: 5000, date: '2026-05-22T08:10:00.000Z', isSimulated: false },
      { id: 'pay_105', email: 'alice@example.com', uid: 'user1_uid', planName: '월간 무제한 패스', planId: 'monthly_sub', amount: 20000, date: '2026-05-15T14:00:00.000Z', isSimulated: false },
      { id: 'pay_106', email: 'tarot_master@gmail.com', uid: 'user5_uid', planName: '5회 할인 쿠폰', planId: 'coupon_5', amount: 3000, date: '2026-05-05T16:30:00.000Z', isSimulated: true },
      { id: 'pay_107', email: 'star_angel@daum.net', uid: 'user4_uid', planName: '월간 무제한 패스', planId: 'monthly_sub', amount: 20000, date: '2026-04-20T10:15:00.000Z', isSimulated: false },
      { id: 'pay_108', email: 'alice@example.com', uid: 'user1_uid', planName: '10회 할인 쿠폰', planId: 'coupon_10', amount: 5000, date: '2026-04-05T11:00:00.000Z', isSimulated: false },
      { id: 'pay_109', email: 'bob@gmail.com', uid: 'user2_uid', planName: '5회 할인 쿠폰', planId: 'coupon_5', amount: 3000, date: '2026-03-12T15:20:00.000Z', isSimulated: false },
      { id: 'pay_110', email: 'star_angel@daum.net', uid: 'user4_uid', planName: '월간 무제한 패스', planId: 'monthly_sub', amount: 20000, date: '2026-03-01T09:00:00.000Z', isSimulated: true },
      { id: 'pay_111', email: 'cosmic_lover@naver.com', uid: 'user3_uid', planName: '10회 할인 쿠폰', planId: 'coupon_10', amount: 5000, date: '2026-02-15T13:40:00.000Z', isSimulated: false },
      { id: 'pay_112', email: 'alice@example.com', uid: 'user1_uid', planName: '월간 무제한 패스', planId: 'monthly_sub', amount: 20000, date: '2025-12-10T17:10:00.000Z', isSimulated: false },
      { id: 'pay_113', email: 'star_angel@daum.net', uid: 'user4_uid', planName: '5회 할인 쿠폰', planId: 'coupon_5', amount: 3000, date: '2025-10-25T11:00:00.000Z', isSimulated: false },
      { id: 'pay_114', email: 'bob@gmail.com', uid: 'user2_uid', planName: '월간 무제한 패스', planId: 'monthly_sub', amount: 20000, date: '2024-05-20T14:30:00.000Z', isSimulated: false }
    ];

    const sampleHistories = [
      {
        uid: 'user1_uid',
        email: 'alice@example.com',
        question: '다음 달에 계획 중인 프로젝트가 성공할까요?',
        selectedCards: [
          { id: 2, name: 'The Magician', frontImage: '/images/tarot-front-2.jpg' },
          { id: 14, name: 'The Chariot', frontImage: '/images/tarot-front-14.jpg' },
          { id: 22, name: 'The World', frontImage: '/images/tarot-front-22.jpg' }
        ],
        interpretation: '현재 하시는 일이 매우 긍정적인 방향으로 가고 있습니다. 마법사의 창조력과 전차의 거침없는 추진력을 통해 마침내 세계 카드가 뜻하는 완벽한 성취와 조화를 이루게 될 것입니다.',
        createdAt: new Date('2026-05-26T15:45:12.000Z')
      },
      {
        uid: 'user1_uid',
        email: 'alice@example.com',
        question: '헤어진 연인과 연락이 닿을 수 있을까요?',
        selectedCards: [
          { id: 16, name: 'The Hermit', frontImage: '/images/tarot-front-16.jpg' },
          { id: 25, name: 'The Moon', frontImage: '/images/tarot-front-25.jpg' },
          { id: 13, name: 'The Lovers', frontImage: '/images/tarot-front-13.jpg' }
        ],
        interpretation: '은둔자 카드로 미루어 보아 상대방은 현재 혼자만의 시간과 사색을 즐기고 있습니다. 달 카드로 인해 서로간의 오해와 불안감이 남아있지만, 조만간 연인 카드가 뜻하는 조화로운 결합의 기회가 올 것입니다.',
        createdAt: new Date('2026-05-22T10:20:00.000Z')
      },
      {
        uid: 'user2_uid',
        email: 'bob@gmail.com',
        question: '이번 주 주식 투자 성과가 어떻게 될까요?',
        selectedCards: [
          { id: 17, name: 'Wheel of Fortune', frontImage: '/images/tarot-front-17.jpg' },
          { id: 18, name: 'Justice', frontImage: '/images/tarot-front-18.jpg' },
          { id: 23, name: 'The Tower', frontImage: '/images/tarot-front-23.jpg' }
        ],
        interpretation: '운명의 수레바퀴가 돌면서 예상치 못한 소용돌이가 예상됩니다. 탑 카드는 갑작스러운 변동이나 충격을 뜻하므로 무리한 투자는 피하셔야 합니다. 최종적으로 정의 카드가 지렛대 역할을 하여 균형을 잡을 것입니다.',
        createdAt: new Date('2026-05-24T13:15:30.000Z')
      },
      {
        uid: 'user3_uid',
        email: 'cosmic_lover@naver.com',
        question: '새로 입사한 회사의 분위기는 어떨까요?',
        selectedCards: [
          { id: 4, name: 'The Empress', frontImage: '/images/tarot-front-4.jpg' },
          { id: 6, name: 'The Hierophant', frontImage: '/images/tarot-front-6.jpg' },
          { id: 26, name: 'The Sun', frontImage: '/images/tarot-front-26.jpg' }
        ],
        interpretation: '매우 풍요롭고 포용력 있는 회사입니다. 여황제의 비옥한 에너지가 당신을 든든하게 받쳐주며, 교황 카드가 조언하듯 훌륭한 선배나 멘토를 만나 크게 발전할 것입니다. 태양 카드처럼 밝고 활력 넘치는 성공이 예상됩니다.',
        createdAt: new Date('2026-05-23T18:50:00.000Z')
      },
      {
        uid: 'user4_uid',
        email: 'star_angel@daum.net',
        question: '올해 건강 상태가 어떨까요?',
        selectedCards: [
          { id: 15, name: 'Strength', frontImage: '/images/tarot-front-15.jpg' },
          { id: 21, name: 'Temperance', frontImage: '/images/tarot-front-21.jpg' },
          { id: 24, name: 'The Star', frontImage: '/images/tarot-front-24.jpg' }
        ],
        interpretation: '매우 긍정적입니다. 힘 카드가 지탱하는 강인한 인내와 극복 의지 덕에 어떤 가벼운 질환도 극복합니다. 절제 카드와 별 카드의 조합은 몸과 마음의 조화로운 치유와 정화를 뜻합니다.',
        createdAt: new Date('2026-05-21T20:12:00.000Z')
      }
    ];

    try {
      const batch = writeBatch(db);

      // 1. 유저 더미 생성
      dummyUsers.forEach(u => {
        const ref = doc(db, 'users', u.uid);
        batch.set(ref, {
          email: u.email,
          role: u.role,
          couponCount: u.couponCount,
          usedFreeCoupon: u.usedFreeCoupon,
          createdAt: u.signupDate,
          updatedAt: new Date().toISOString()
        });
      });

      // 2. 결제 더미 생성
      dummyPayments.forEach(p => {
        const ref = doc(db, 'payments', p.id);
        batch.set(ref, {
          uid: p.uid,
          paymentId: p.id,
          planName: p.planName,
          planId: p.planId,
          amount: p.amount,
          buyerEmail: p.email,
          createdAt: new Date(p.date),
          isSimulated: p.isSimulated
        });
      });

      // 3. 타로 이력 생성
      sampleHistories.forEach((h, i) => {
        const ref = doc(collection(db, 'tarot_history'));
        batch.set(ref, {
          uid: h.uid,
          question: h.question,
          selectedCards: h.selectedCards,
          interpretation: h.interpretation,
          createdAt: h.createdAt
        });
      });

      await batch.commit();
      await loadData();
      alert('📊 Firestore 데이터베이스에 모의 샘플 데이터 생성 및 적재가 완료되었습니다.');
    } catch (e) {
      console.error("샘플 데이터 생성 중 오류 발생:", e);
      alert('샘플 생성 실패: ' + e.message);
    }
  };

  // Firestore 실시간 데이터 로드
  const loadData = async () => {
    try {
      // 1. 유저 로드
      const usersSnap = await getDocs(collection(db, 'users'));
      const parsedUsers = [];
      usersSnap.forEach(docSnap => {
        parsedUsers.push({ id: docSnap.id, ...docSnap.data() });
      });
      setUsersList(parsedUsers);

      // 2. 결제 로드
      const paymentsSnap = await getDocs(collection(db, 'payments'));
      const parsedPayments = [];
      paymentsSnap.forEach(docSnap => {
        const data = docSnap.data();
        let dateStr = '';
        if (data.createdAt && typeof data.createdAt.toDate === 'function') {
          dateStr = data.createdAt.toDate().toISOString();
        } else if (data.date) {
          dateStr = data.date;
        } else {
          dateStr = new Date().toISOString();
        }
        parsedPayments.push({
          id: docSnap.id,
          ...data,
          date: dateStr,
          email: data.buyerEmail || data.email || 'unknown'
        });
      });
      setPaymentsList(parsedPayments);

      // 3. 전체 히스토리 로드
      const historySnap = await getDocs(collection(db, 'tarot_history'));
      const allHistories = [];
      historySnap.forEach(docSnap => {
        const data = docSnap.data();
        let dateStr = '';
        if (data.createdAt && typeof data.createdAt.toDate === 'function') {
          dateStr = data.createdAt.toDate().toLocaleString('ko-KR');
        } else if (data.date) {
          dateStr = data.date;
        } else {
          dateStr = new Date().toLocaleString('ko-KR');
        }

        let isoDate = '';
        if (data.createdAt && typeof data.createdAt.toDate === 'function') {
          isoDate = data.createdAt.toDate().toISOString();
        } else {
          isoDate = new Date().toISOString();
        }

        const matchingUser = parsedUsers.find(u => u.uid === data.uid);
        const userEmail = matchingUser ? matchingUser.email : (data.email || 'Guest (비회원)');

        allHistories.push({
          id: docSnap.id,
          ...data,
          date: dateStr,
          isoDate: isoDate,
          email: userEmail,
          isGuest: !data.uid
        });
      });

      // 날짜 기준 정렬 (최신순)
      allHistories.sort((a, b) => {
        const timeA = new Date(a.isoDate).getTime();
        const timeB = new Date(b.isoDate).getTime();
        return timeB - timeA;
      });

      setHistoryList(allHistories);
    } catch (e) {
      console.error("어드민 데이터 로딩 에러:", e);
    }
  };

  useEffect(() => {
    if (user && user.role === 'admin') {
      loadData();
    }
  }, [user]);

  // 어드민 세션 가드
  const isAdmin = user && user.role === 'admin';

  // 로그인 제출 핸들러 (비동기화)
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    if (!emailInput || !passwordInput) {
      setLoginError('아이디와 비밀번호를 모두 입력해 주세요.');
      return;
    }
    const res = await login(emailInput, passwordInput);
    if (res.success) {
      if (rememberEmail) {
        localStorage.setItem('rememberedAdminEmail', emailInput);
      } else {
        localStorage.removeItem('rememberedAdminEmail');
      }
      // 어드민 로그인 직후 데이터 로드
      await loadData();
    } else {
      setLoginError(res.message || '로그인 실패. 정보를 확인해 주세요.');
    }
  };

  // 주요 통계 계산 (useMemo 사용)
  const stats = useMemo(() => {
    const totalUsers = usersList.length;
    const totalConsultations = historyList.length;
    
    // 총 매출액 (모의 결제 포함 여부에 상관없이 전체 합산)
    const totalRevenue = paymentsList.reduce((acc, p) => acc + p.amount, 0);
    const averagePayment = paymentsList.length > 0 ? Math.round(totalRevenue / paymentsList.length) : 0;

    // 인기 타로 카드 랭킹 산출
    const cardCounts = {};
    historyList.forEach(hist => {
      if (hist.selectedCards && Array.isArray(hist.selectedCards)) {
        hist.selectedCards.forEach(card => {
          const cardId = card.id;
          cardCounts[cardId] = (cardCounts[cardId] || 0) + 1;
        });
      }
    });

    const sortedCards = Object.entries(cardCounts)
      .map(([id, count]) => {
        const parsedId = parseInt(id);
        const cardInfo = CARD_MAP[parsedId] || { name: `카드 #${parsedId}`, image: `https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5` };
        return {
          id: parsedId,
          name: cardInfo.name,
          image: cardInfo.image,
          count
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 3); // top 3

    return {
      totalUsers,
      totalConsultations,
      totalRevenue,
      averagePayment,
      topCards: sortedCards
    };
  }, [usersList, historyList, paymentsList]);

  // 차트 렌더링 데이터 준비 (주간/월간/년간)
  const chartData = useMemo(() => {
    const now = new Date();
    
    if (chartPeriod === 'weekly') {
      // 최근 7일 (오늘 포함)
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        days.push({
          label: `${d.getMonth() + 1}/${d.getDate()}`,
          dateStr: d.toISOString().split('T')[0],
          amount: 0
        });
      }

      paymentsList.forEach(p => {
        const pDateStr = p.date.split('T')[0];
        const match = days.find(day => day.dateStr === pDateStr);
        if (match) {
          match.amount += p.amount;
        }
      });

      return days;
    } else if (chartPeriod === 'monthly') {
      // 최근 6개월
      const months = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push({
          label: `${d.getMonth() + 1}월`,
          yearMonth: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
          amount: 0
        });
      }

      paymentsList.forEach(p => {
        const pYearMonth = p.date.substring(0, 7); // YYYY-MM
        const match = months.find(m => {
          // pYearMonth는 YYYY-MM 구조이고 m.yearMonth 도 YYYY-MM
          return pYearMonth === m.yearMonth;
        });
        if (match) {
          match.amount += p.amount;
        }
      });

      return months;
    } else {
      // 최근 5개년
      const years = [];
      const currentYear = now.getFullYear();
      for (let i = 4; i >= 0; i--) {
        years.push({
          label: `${currentYear - i}년`,
          year: String(currentYear - i),
          amount: 0
        });
      }

      paymentsList.forEach(p => {
        const pYear = p.date.substring(0, 4); // YYYY
        const match = years.find(y => y.year === pYear);
        if (match) {
          match.amount += p.amount;
        }
      });

      return years;
    }
  }, [chartPeriod, paymentsList]);

  // SVG 차트 좌표 계산용 헬퍼
  const svgDimensions = { width: 600, height: 220, paddingX: 50, paddingY: 30 };
  const { points, areaPoints, maxVal } = useMemo(() => {
    const { width, height, paddingX, paddingY } = svgDimensions;
    const chartW = width - paddingX * 2;
    const chartH = height - paddingY * 2;
    const maxVal = Math.max(...chartData.map(d => d.amount), 10000); // 0 방지용

    const points = chartData.map((d, i) => {
      const x = paddingX + (i / (chartData.length - 1)) * chartW;
      const y = (height - paddingY) - (d.amount / maxVal) * chartH;
      return { x, y, label: d.label, amount: d.amount };
    });

    // 영역 색칠용 좌표 구성 (바닥 선 추가)
    let areaPoints = '';
    if (points.length > 0) {
      areaPoints = `M ${points[0].x} ${height - paddingY} `;
      points.forEach(p => {
        areaPoints += `L ${p.x} ${p.y} `;
      });
      areaPoints += `L ${points[points.length - 1].x} ${height - paddingY} Z`;
    }

    return { points, areaPoints, maxVal };
  }, [chartData]);

  // 필터링된 회원 목록
  const filteredUsers = useMemo(() => {
    return usersList.filter(u => {
      if (searchUserEmail) {
        return u.email.toLowerCase().includes(searchUserEmail.toLowerCase());
      }
      return true;
    });
  }, [usersList, searchUserEmail]);

  // 필터링된 상담 로그 목록
  const filteredHistory = useMemo(() => {
    return historyList.filter(h => {
      // 1. 유형 필터
      if (searchHistoryFilter === 'member' && h.isGuest) return false;
      if (searchHistoryFilter === 'guest' && !h.isGuest) return false;

      // 2. 키워드 검색 (이메일, 질문, 해석 요약 전체)
      if (searchHistoryKeyword) {
        const keyword = searchHistoryKeyword.toLowerCase();
        const emailMatch = h.email.toLowerCase().includes(keyword);
        const questionMatch = h.question.toLowerCase().includes(keyword);
        const interpretationMatch = h.interpretation.toLowerCase().includes(keyword);
        return emailMatch || questionMatch || interpretationMatch;
      }
      return true;
    });
  }, [historyList, searchHistoryFilter, searchHistoryKeyword]);

  // 필터링된 결제 목록
  const filteredPayments = useMemo(() => {
    return paymentsList.filter(p => {
      if (searchPaymentEmail) {
        return p.email.toLowerCase().includes(searchPaymentEmail.toLowerCase());
      }
      return true;
    });
  }, [paymentsList, searchPaymentEmail]);

  // 권한은 있으나 일반 회원일 때 띄워줄 가드
  if (user && user.role !== 'admin') {
    return (
      <div className="min-h-screen py-24 px-4 bg-radial-cosmic flex flex-col justify-center items-center">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-card max-w-md w-full p-8 border border-rose-300 shadow-2xl text-center relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-rose-500"></div>
          <div className="p-4 bg-rose-100/80 border border-rose-200 rounded-full w-20 h-20 flex items-center justify-center text-rose-600 mb-6 mx-auto">
            <ShieldAlert className="w-12 h-12" />
          </div>
          <h2 className="text-2xl font-bold text-purple-950 font-serif mb-3">관리자 권한 없음</h2>
          <p className="text-purple-800 text-sm mb-2 leading-relaxed">
            로그인하신 계정(<span className="font-semibold text-rose-600">{user.email}</span>)은 일반 회원 등급입니다.
          </p>
          <p className="text-purple-800 text-xs mb-8 leading-relaxed">
            관리자 대시보드에 진입하기 위해서는<br />어드민 전용 계정 인증이 필요합니다.
          </p>

          <div className="space-y-3">
            <button
              onClick={() => {
                logout();
                navigate('/admin');
              }}
              className="w-full py-3 bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white font-bold rounded-xl shadow-lg border-0 transition-all text-sm"
            >
              로그아웃 후 관리자 로그인
            </button>
            <button
              onClick={() => navigate('/')}
              className="w-full py-3 bg-purple-50 hover:bg-purple-100 text-purple-950 font-semibold rounded-xl border border-purple-200 transition-all text-sm"
            >
              메인 홈으로 이동
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // 비로그인 상태 가드 (어드민 전용 로그인 폼 렌더링)
  if (!user) {
    return (
      <div className="min-h-screen py-24 px-4 bg-radial-cosmic flex flex-col justify-center items-center">
        {/* 데코 오라클 장식 */}
        <div className="absolute top-1/4 left-1/3 w-80 h-80 bg-purple-300 rounded-full filter blur-3xl opacity-20 pointer-events-none animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/3 w-80 h-80 bg-indigo-300 rounded-full filter blur-3xl opacity-20 pointer-events-none animate-pulse delay-700"></div>

        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="glass-card max-w-md w-full p-8 border border-purple-200/50 shadow-2xl z-10 relative overflow-hidden"
        >
          {/* 아우라 효과 */}
          <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-amber-400 to-purple-600 rounded-full filter blur-2xl opacity-30"></div>
          
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center p-3 bg-purple-100 border border-purple-200 rounded-full text-purple-700 mb-3">
              <Sparkles className="w-8 h-8 text-purple-700 animate-spin-slow" />
            </div>
            <h2 className="text-2xl font-bold text-purple-950 font-serif tracking-wider">Tarot Angel Admin</h2>
            <p className="text-xs text-purple-800 mt-1">타로 대시보드 관리자 전용 인증</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-5 text-start">
            <div>
              <label className="block text-xs font-semibold text-purple-900 mb-1.5 pl-1">어드민 계정 ID</label>
              <input
                type="text"
                placeholder="ID를 입력하세요"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                className="w-full px-4 py-3 rounded-xl glass-input border border-purple-200 text-purple-950 placeholder-purple-400/80 text-sm focus:outline-none"
              />
              <div className="flex items-center mt-2 pl-1">
                <input
                  id="rememberAdminEmail"
                  type="checkbox"
                  checked={rememberEmail}
                  onChange={(e) => setRememberEmail(e.target.checked)}
                  className="w-4 h-4 text-purple-700 border-purple-300 rounded focus:ring-purple-500 cursor-pointer"
                />
                <label htmlFor="rememberAdminEmail" className="ml-2 text-xs text-purple-900 font-semibold cursor-pointer select-none">
                  아이디 기억하기
                </label>
              </div>
            </div>
            
            <div>
              <label className="block text-xs font-semibold text-purple-900 mb-1.5 pl-1">비밀번호</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="비밀번호를 입력하세요"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full pl-4 pr-12 py-3 rounded-xl glass-input border border-purple-200 text-purple-950 placeholder-purple-400/80 text-sm focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-purple-650 hover:text-purple-850 bg-transparent border-0 focus:outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs flex items-center space-x-1.5">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-3.5 bg-gradient-to-r from-purple-700 to-indigo-700 hover:from-purple-800 hover:to-indigo-800 text-white font-bold rounded-xl shadow-lg border-0 transition-all text-sm tracking-wider"
            >
              인증 및 대시보드 진입
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-purple-100 text-center">
            <button 
              onClick={() => navigate('/')}
              className="text-xs text-purple-700 hover:text-purple-950 transition-colors font-medium bg-transparent border-0"
            >
              ← 일반 사용자 메인 홈으로 돌아가기
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // 어드민 대시보드 본문 렌더링
  return (
    <div className="min-h-screen py-24 px-4 sm:px-6 lg:px-8 relative overflow-visible bg-radial-cosmic">
      {/* 우주 안개 오라클 장식 */}
      <div className="absolute top-1/6 left-1/4 w-96 h-96 bg-purple-200 rounded-full filter blur-3xl opacity-20 pointer-events-none animate-pulse"></div>
      <div className="absolute bottom-1/6 right-1/4 w-96 h-96 bg-indigo-200 rounded-full filter blur-3xl opacity-20 pointer-events-none animate-pulse delay-1000"></div>

      <div className="max-w-7xl mx-auto z-10 relative">
        
        {/* 대시보드 헤더 */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-extrabold text-purple-950 tracking-wider font-serif flex items-center gap-2">
              <Sparkles className="w-7 h-7 text-amber-600 animate-pulse" />
              어드민 대시보드
            </h1>
            <p className="text-purple-800 text-xs sm:text-sm mt-1">타로 서비스의 실시간 지표 분석 및 결제/상담 관리 시스템</p>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            {/* 데이터가 적거나 없을 때 Dummy 데이터 채우기용 버튼 */}
            <button
              onClick={initializeDummyData}
              className="flex items-center space-x-1 py-2 px-4 bg-white/60 hover:bg-white/80 text-purple-950 font-bold rounded-xl border border-purple-200 shadow-sm text-xs transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>모의 샘플 데이터 생성</span>
            </button>

            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="flex items-center space-x-1 py-2 px-4 bg-gradient-to-r from-rose-500 to-orange-500 hover:from-rose-600 hover:to-orange-600 text-white font-bold rounded-xl border-0 shadow-sm text-xs transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>어드민 로그아웃</span>
            </button>
          </div>
        </div>

        {/* 1. 요약 통계 위젯 카드 영역 */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-8">
          {/* 가입 회원 수 */}
          <motion.div 
            whileHover={{ y: -3 }}
            className="glass-card p-5 sm:p-6 border border-purple-100 shadow-lg relative overflow-hidden bg-white/60 flex items-center space-x-4"
          >
            <div className="p-3 bg-purple-100 rounded-2xl text-purple-700">
              <Users className="w-6 h-6" />
            </div>
            <div className="text-start">
              <span className="text-[10px] sm:text-xs text-purple-800 font-medium">누적 가입 회원</span>
              <h3 className="text-xl sm:text-2xl font-extrabold text-purple-950 mt-0.5">{stats.totalUsers.toLocaleString()}명</h3>
            </div>
          </motion.div>

          {/* 누적 상담 수 */}
          <motion.div 
            whileHover={{ y: -3 }}
            className="glass-card p-5 sm:p-6 border border-purple-100 shadow-lg relative overflow-hidden bg-white/60 flex items-center space-x-4"
          >
            <div className="p-3 bg-indigo-100 rounded-2xl text-indigo-700">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div className="text-start">
              <span className="text-[10px] sm:text-xs text-purple-800 font-medium">누적 타로 상담</span>
              <h3 className="text-xl sm:text-2xl font-extrabold text-purple-950 mt-0.5">{stats.totalConsultations.toLocaleString()}회</h3>
            </div>
          </motion.div>

          {/* 누적 매출액 */}
          <motion.div 
            whileHover={{ y: -3 }}
            className="glass-card p-5 sm:p-6 border border-purple-100 shadow-lg relative overflow-hidden bg-white/60 flex items-center space-x-4"
          >
            <div className="p-3 bg-amber-100 rounded-2xl text-amber-700">
              <CreditCard className="w-6 h-6" />
            </div>
            <div className="text-start">
              <span className="text-[10px] sm:text-xs text-purple-800 font-medium">누적 결제 매출</span>
              <h3 className="text-xl sm:text-2xl font-extrabold text-purple-950 mt-0.5">₩{stats.totalRevenue.toLocaleString()}</h3>
            </div>
          </motion.div>

          {/* 평균 결제 금액 */}
          <motion.div 
            whileHover={{ y: -3 }}
            className="glass-card p-5 sm:p-6 border border-purple-100 shadow-lg relative overflow-hidden bg-white/60 flex items-center space-x-4"
          >
            <div className="p-3 bg-emerald-100 rounded-2xl text-emerald-700">
              <Award className="w-6 h-6" />
            </div>
            <div className="text-start">
              <span className="text-[10px] sm:text-xs text-purple-800 font-medium">평균 결제 금액</span>
              <h3 className="text-xl sm:text-2xl font-extrabold text-purple-950 mt-0.5">₩{stats.averagePayment.toLocaleString()}</h3>
            </div>
          </motion.div>
        </div>

        {/* 2. 매출 추이 SVG 차트 및 인기 타로 랭킹 */}
        <div className="grid lg:grid-cols-3 gap-6 mb-8">
          
          {/* SVG 커스텀 차트 */}
          <div className="lg:col-span-2 glass-card p-6 border border-purple-100 shadow-xl bg-white/70 flex flex-col justify-between">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-bold text-purple-950 font-serif flex items-center gap-1.5">
                <span>📈 매출 추이 차트</span>
              </h2>
              {/* 기간 선택 탭 */}
              <div className="flex bg-purple-100/50 p-1 rounded-xl border border-purple-200">
                <button
                  onClick={() => { setChartPeriod('weekly'); setHoveredDataPoint(null); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    chartPeriod === 'weekly' ? 'bg-purple-700 text-white shadow-sm' : 'text-purple-850 hover:bg-purple-100'
                  }`}
                >
                  주간
                </button>
                <button
                  onClick={() => { setChartPeriod('monthly'); setHoveredDataPoint(null); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    chartPeriod === 'monthly' ? 'bg-purple-700 text-white shadow-sm' : 'text-purple-850 hover:bg-purple-100'
                  }`}
                >
                  월간
                </button>
                <button
                  onClick={() => { setChartPeriod('yearly'); setHoveredDataPoint(null); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    chartPeriod === 'yearly' ? 'bg-purple-700 text-white shadow-sm' : 'text-purple-850 hover:bg-purple-100'
                  }`}
                >
                  년간
                </button>
              </div>
            </div>

            {/* SVG 차트 본체 */}
            <div className="relative w-full flex justify-center py-2">
              <svg 
                viewBox={`0 0 ${svgDimensions.width} ${svgDimensions.height}`} 
                className="w-full overflow-visible"
              >
                <defs>
                  {/* 채우기 그라데이션 */}
                  <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#9333ea" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#818cf8" stopOpacity="0.0" />
                  </linearGradient>
                  {/* 스트로크 그라데이션 */}
                  <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#a855f7" />
                    <stop offset="50%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#ec4899" />
                  </linearGradient>
                  {/* 그리드 패턴 */}
                  <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(147, 51, 234, 0.05)" strokeWidth="1" />
                  </pattern>
                </defs>

                {/* 그리드 및 배경 */}
                <rect width={svgDimensions.width} height={svgDimensions.height} fill="url(#grid)" />
                
                {/* 하단 기준 가로선 */}
                <line 
                  x1={svgDimensions.paddingX} 
                  y1={svgDimensions.height - svgDimensions.paddingY} 
                  x2={svgDimensions.width - svgDimensions.paddingX} 
                  y2={svgDimensions.height - svgDimensions.paddingY} 
                  stroke="rgba(147, 51, 234, 0.2)" 
                  strokeWidth="1.5" 
                />

                {/* 1. Area 그라데이션 면 */}
                {areaPoints && <path d={areaPoints} fill="url(#chartGradient)" />}

                {/* 2. 꺾은선 (Line Path) */}
                {points.length > 0 && (
                  <path
                    d={`M ${points[0].x} ${points[0].y} ` + points.slice(1).map(p => `L ${p.x} ${p.y}`).join(' ')}
                    fill="none"
                    stroke="url(#lineGradient)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* 3. 데이터 포인트 닷(Circles) */}
                {points.map((p, idx) => (
                  <g key={idx}>
                    {/* 호버 반응용 투명한 큰 동그라미 */}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="12"
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredDataPoint(idx)}
                      onMouseLeave={() => setHoveredDataPoint(null)}
                    />
                    {/* 실제 보이는 예쁜 도트 */}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="5.5"
                      fill="#ffffff"
                      stroke="#8b5cf6"
                      strokeWidth="3.5"
                      className="transition-all duration-200 pointer-events-none"
                      style={{
                        transform: hoveredDataPoint === idx ? 'scale(1.4)' : 'none',
                        transformOrigin: `${p.x}px ${p.y}px`
                      }}
                    />
                  </g>
                ))}

                {/* 4. 가로축 텍스트 라벨 (Labels) */}
                {points.map((p, idx) => (
                  <text
                    key={idx}
                    x={p.x}
                    y={svgDimensions.height - 8}
                    textAnchor="middle"
                    className="text-[10px] font-semibold fill-purple-900 font-mono"
                  >
                    {p.label}
                  </text>
                ))}

                {/* 5. 세로축 눈금값 (Y-axis markers - 최하단 0원과 최상단 최댓값) */}
                <text
                  x={svgDimensions.paddingX - 8}
                  y={svgDimensions.height - svgDimensions.paddingY + 4}
                  textAnchor="end"
                  className="text-[9px] font-semibold fill-purple-800 font-mono"
                >
                  ₩0
                </text>
                <text
                  x={svgDimensions.paddingX - 8}
                  y={svgDimensions.paddingY + 4}
                  textAnchor="end"
                  className="text-[9px] font-semibold fill-purple-800 font-mono"
                >
                  ₩{(Math.round(maxVal / 1000) * 1000).toLocaleString()}
                </text>

                {/* 6. 인터랙티브 툴팁 노출 */}
                {hoveredDataPoint !== null && points[hoveredDataPoint] && (
                  <g>
                    {/* 수직 하이라이트 빔 라인 */}
                    <line 
                      x1={points[hoveredDataPoint].x} 
                      y1={svgDimensions.paddingY} 
                      x2={points[hoveredDataPoint].x} 
                      y2={svgDimensions.height - svgDimensions.paddingY} 
                      stroke="#8b5cf6" 
                      strokeWidth="1.2" 
                      strokeDasharray="4,4" 
                      className="pointer-events-none"
                    />
                    
                    {/* 툴팁 말풍선 */}
                    <foreignObject
                      x={Math.max(10, Math.min(svgDimensions.width - 150, points[hoveredDataPoint].x - 70))}
                      y={Math.max(10, points[hoveredDataPoint].y - 65)}
                      width="140"
                      height="50"
                      className="pointer-events-none"
                    >
                      <div className="bg-purple-950/90 text-white rounded-xl p-2 border border-purple-400 shadow-xl text-center backdrop-blur-sm">
                        <p className="text-[9px] text-purple-300 font-medium font-sans mb-0.5">{points[hoveredDataPoint].label} 매출</p>
                        <p className="text-xs font-bold font-mono">₩{points[hoveredDataPoint].amount.toLocaleString()}</p>
                      </div>
                    </foreignObject>
                  </g>
                )}
              </svg>
            </div>
            <div className="text-[10px] text-purple-450 mt-1">※ 차트 도트에 마우스를 올리면 상세 매출액 확인 가능</div>
          </div>

          {/* 인기 타로 카드 랭킹 */}
          <div className="glass-card p-6 border border-purple-100 shadow-xl bg-white/70 flex flex-col justify-between">
            <h2 className="text-lg font-bold text-purple-950 font-serif mb-4 flex items-center gap-1">
              <span>🌟 인기 타로 랭킹</span>
            </h2>

            {stats.topCards.length > 0 ? (
              <div className="space-y-4 flex-1 flex flex-col justify-center">
                {stats.topCards.map((card, i) => (
                  <div key={card.id} className="flex items-center space-x-3.5 p-2.5 rounded-xl bg-white/40 border border-purple-100 hover:border-purple-300 transition-all">
                    {/* 순위 마커 */}
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-black ${
                      i === 0 ? 'bg-amber-400 text-purple-950' : i === 1 ? 'bg-slate-300 text-purple-950' : 'bg-orange-300 text-purple-950'
                    }`}>
                      {i + 1}
                    </div>

                    {/* 카드 썸네일 */}
                    <div className="w-10 h-14 rounded-lg overflow-hidden border border-purple-200 flex-shrink-0 bg-purple-50">
                      <img 
                        src={card.image} 
                        alt={card.name} 
                        className="w-full h-full object-cover" 
                        onError={(e) => {
                          e.target.onerror = null;
                          e.target.src = "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?q=80&w=300&auto=format&fit=crop";
                        }}
                      />
                    </div>

                    <div className="flex-1 text-start min-w-0">
                      <h4 className="text-xs font-bold text-purple-950 truncate font-serif">{card.name}</h4>
                      <p className="text-[10px] text-purple-800 font-semibold font-mono mt-0.5">선택 빈도 : {card.count}회</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center py-6 text-purple-800">
                <AlertCircle className="w-8 h-8 text-purple-400 mb-2 animate-bounce" />
                <p className="text-xs">상담 로그가 부족하여<br />랭킹을 산출할 수 없습니다.</p>
              </div>
            )}
          </div>
        </div>

        {/* 3. 탭 네비게이션 */}
        <div className="flex border-b border-purple-200/50 mb-6 gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`py-3 px-5 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'border-purple-700 text-purple-950'
                : 'border-transparent text-purple-800 hover:text-purple-950'
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>종합 대시보드</span>
          </button>
          
          <button
            onClick={() => setActiveTab('users')}
            className={`py-3 px-5 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'users'
                ? 'border-purple-700 text-purple-950'
                : 'border-transparent text-purple-800 hover:text-purple-950'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>회원 관리</span>
          </button>

          <button
            onClick={() => setActiveTab('history')}
            className={`py-3 px-5 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'history'
                ? 'border-purple-700 text-purple-950'
                : 'border-transparent text-purple-800 hover:text-purple-950'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>상담 로그</span>
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            className={`py-3 px-5 text-sm font-bold border-b-2 transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'payments'
                ? 'border-purple-700 text-purple-950'
                : 'border-transparent text-purple-800 hover:text-purple-950'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>결제 관리</span>
          </button>
        </div>

        {/* 4. 탭 콘텐츠 영역 */}
        <div className="glass-card p-6 border border-purple-100 shadow-xl bg-white/70 text-start min-h-[300px]">
          
          {/* 종합 대시보드 탭 */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center border-b border-purple-100 pb-3">
                <h3 className="text-base font-bold text-purple-950 font-serif">⚡ 실시간 최근 이벤트 목록</h3>
                <span className="text-xs text-purple-750 font-mono">가장 최근 발생한 결제 및 상담 리딩 기록</span>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                {/* 최근 결제 건수 */}
                <div>
                  <h4 className="text-xs font-bold text-purple-950 mb-3 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                    최근 결제 내역 (5건)
                  </h4>
                  <div className="space-y-3">
                    {paymentsList.slice(0, 5).map(pay => (
                      <div key={pay.id} className="p-3 bg-white/40 border border-purple-100 rounded-xl text-xs flex justify-between items-center">
                        <div>
                          <p className="font-bold text-purple-950">{pay.email}</p>
                          <p className="text-[10px] text-purple-800 mt-0.5">{pay.planName} · {new Date(pay.date).toLocaleString('ko-KR')}</p>
                        </div>
                        <span className="font-mono font-bold text-purple-950 text-right">
                          ₩{pay.amount.toLocaleString()}
                        </span>
                      </div>
                    ))}
                    {paymentsList.length === 0 && (
                      <p className="text-xs text-purple-800 text-center py-6">결제 이력이 없습니다.</p>
                    )}
                  </div>
                </div>

                {/* 최근 상담 내역 */}
                <div>
                  <h4 className="text-xs font-bold text-purple-950 mb-3 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                    최근 상담 히스토리 (5건)
                  </h4>
                  <div className="space-y-3">
                    {historyList.slice(0, 5).map(hist => (
                      <div key={hist.id} className="p-3 bg-white/40 border border-purple-100 rounded-xl text-xs">
                        <div className="flex justify-between">
                          <span className="font-bold text-purple-950">{hist.email}</span>
                          <span className="text-[9px] text-purple-800 font-mono">{hist.date}</span>
                        </div>
                        <p className="text-purple-950 mt-1 font-serif text-[11px] truncate">Q. {hist.question}</p>
                      </div>
                    ))}
                    {historyList.length === 0 && (
                      <p className="text-xs text-purple-800 text-center py-6">상담 이력이 없습니다.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 회원 관리 탭 */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                <h3 className="text-base font-bold text-purple-950 font-serif">👥 전체 가입 회원 관리</h3>
                
                {/* 이메일 검색창 */}
                <div className="relative w-full sm:max-w-xs">
                  <input
                    type="text"
                    placeholder="이메일 검색..."
                    value={searchUserEmail}
                    onChange={(e) => setSearchUserEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl glass-input border border-purple-200 text-purple-950 placeholder-purple-450/80 text-xs focus:outline-none"
                  />
                  <Search className="w-4 h-4 text-purple-600 absolute left-3 top-2.5" />
                </div>
              </div>

              {/* 회원 테이블 */}
              <div className="overflow-x-auto rounded-xl border border-purple-100 bg-white/30">
                <table className="w-full min-w-[600px] divide-y divide-purple-100 text-xs">
                  <thead className="bg-purple-100/50">
                    <tr>
                      <th className="px-4 py-3 text-left font-bold text-purple-950">이메일</th>
                      <th className="px-4 py-3 text-left font-bold text-purple-950">등급 (Role)</th>
                      <th className="px-4 py-3 text-center font-bold text-purple-950">남은 쿠폰</th>
                      <th className="px-4 py-3 text-center font-bold text-purple-950">무료쿠폰 사용여부</th>
                      <th className="px-4 py-3 text-left font-bold text-purple-950">가입일시</th>
                      <th className="px-4 py-3 text-center font-bold text-purple-950">상태</th>
                      <th className="px-4 py-3 text-center font-bold text-purple-950">관리</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-100">
                    {filteredUsers.map((u, i) => (
                      <tr key={i} className="hover:bg-white/40 transition-colors">
                        <td className="px-4 py-3 font-semibold text-purple-950">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            u.role === 'admin' 
                              ? 'bg-rose-100 text-rose-700' 
                              : u.role === 'premium' 
                              ? 'bg-amber-100 text-amber-800' 
                              : 'bg-purple-100 text-purple-800'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center font-mono font-bold text-purple-950">
                          {u.role === 'premium' ? '∞' : `${u.couponCount || 0}개`}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`text-[10px] ${u.usedFreeCoupon ? 'text-emerald-700 font-bold' : 'text-purple-400'}`}>
                            {u.usedFreeCoupon ? '사용완료' : '미사용'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-purple-800 font-mono text-[11px]">
                          {u.signupDate ? new Date(u.signupDate).toLocaleString('ko-KR') : '정보 없음'}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {u.status === 'withdrawn' ? (
                            u.withdrawalType === 'forced' ? (
                              <span className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded text-[10px] font-bold">
                                강제탈퇴
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-bold">
                                자의탈퇴
                              </span>
                            )
                          ) : (
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-850 rounded text-[10px] font-bold">
                              활동중
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {u.status !== 'withdrawn' && u.role !== 'admin' && u.uid !== user?.uid ? (
                            <button
                              onClick={() => setSelectedForcedUser(u)}
                              className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded text-[10px] font-bold transition-all"
                            >
                              강제 탈퇴
                            </button>
                          ) : (
                            <span className="text-purple-400/80 font-mono">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {filteredUsers.length === 0 && (
                      <tr>
                        <td colSpan="7" className="text-center py-8 text-purple-800">검색 조건에 맞는 회원이 없습니다.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 상담 로그 탭 */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                <h3 className="text-base font-bold text-purple-950 font-serif">🔮 전체 상담 리딩 로그</h3>
                
                <div className="flex gap-2 w-full sm:w-auto">
                  {/* 유형 필터 */}
                  <select
                    value={searchHistoryFilter}
                    onChange={(e) => setSearchHistoryFilter(e.target.value)}
                    className="px-2 py-2 rounded-xl glass-input border border-purple-200 text-purple-950 text-xs focus:outline-none"
                  >
                    <option value="all">전체 내역</option>
                    <option value="member">회원 상담만</option>
                    <option value="guest">게스트만</option>
                  </select>

                  {/* 검색창 */}
                  <div className="relative flex-1 sm:max-w-xs">
                    <input
                      type="text"
                      placeholder="질문 / 해석 / 이메일 검색..."
                      value={searchHistoryKeyword}
                      onChange={(e) => setSearchHistoryKeyword(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl glass-input border border-purple-200 text-purple-950 placeholder-purple-450/80 text-xs focus:outline-none"
                    />
                    <Search className="w-4 h-4 text-purple-600 absolute left-3 top-2.5" />
                  </div>
                </div>
              </div>

              {/* 상담 로그 리스트 */}
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
                {filteredHistory.map(hist => (
                  <div key={hist.id} className="p-4 bg-white/40 border border-purple-100 rounded-xl space-y-3">
                    <div className="flex flex-col sm:flex-row justify-between gap-1.5 text-xs">
                      <div>
                        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold mr-2 ${
                          hist.isGuest ? 'bg-purple-100 text-purple-800' : 'bg-indigo-100 text-indigo-800'
                        }`}>
                          {hist.isGuest ? 'Guest' : 'Member'}
                        </span>
                        <span className="font-bold text-purple-950">{hist.email}</span>
                      </div>
                      <span className="text-[10px] text-purple-800 font-mono flex items-center">
                        <Calendar className="w-3.5 h-3.5 mr-1" />
                        {hist.date}
                      </span>
                    </div>

                    <div className="border-t border-purple-100/50 pt-2.5">
                      <p className="text-xs font-bold text-purple-950 font-serif">Q. {hist.question}</p>
                      <p className="text-[11px] text-purple-850 mt-1.5 leading-relaxed bg-white/50 p-2.5 rounded-lg border border-purple-50">
                        {hist.interpretation}
                      </p>
                    </div>

                    {/* 선택된 타로 카드 3장 노출 */}
                    <div className="flex items-center space-x-3.5">
                      <span className="text-[10px] font-semibold text-purple-900 font-serif">선택된 카드 :</span>
                      <div className="flex flex-wrap gap-1.5">
                        {hist.selectedCards && hist.selectedCards.map((card, idx) => (
                          <span key={idx} className="inline-flex items-center text-[10px] bg-purple-50 border border-purple-200 text-purple-950 px-2 py-0.5 rounded-md">
                            <BookOpen className="w-3 h-3 text-purple-700 mr-1" />
                            {card.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}

                {filteredHistory.length === 0 && (
                  <p className="text-xs text-purple-800 text-center py-10">검색 조건에 부합하는 상담 로그가 없습니다.</p>
                )}
              </div>
            </div>
          )}

          {/* 결제 관리 탭 */}
          {activeTab === 'payments' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
                <h3 className="text-base font-bold text-purple-950 font-serif">💳 서비스 전체 결제 이력</h3>
                
                {/* 이메일 검색창 */}
                <div className="relative w-full sm:max-w-xs">
                  <input
                    type="text"
                    placeholder="결제자 이메일 검색..."
                    value={searchPaymentEmail}
                    onChange={(e) => setSearchPaymentEmail(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl glass-input border border-purple-200 text-purple-950 placeholder-purple-450/80 text-xs focus:outline-none"
                  />
                  <Search className="w-4 h-4 text-purple-600 absolute left-3 top-2.5" />
                </div>
              </div>

              {/* 결제 이력 테이블 */}
              <div className="overflow-x-auto rounded-xl border border-purple-100 bg-white/30">
                <table className="w-full min-w-[700px] divide-y divide-purple-100 text-xs">
                  <thead className="bg-purple-100/50">
                    <tr>
                      <th className="px-4 py-3 text-left font-bold text-purple-950">결제 ID</th>
                      <th className="px-4 py-3 text-left font-bold text-purple-950">주문번호 (Merchant ID)</th>
                      <th className="px-4 py-3 text-left font-bold text-purple-950">회원 이메일</th>
                      <th className="px-4 py-3 text-left font-bold text-purple-950">선택 플랜</th>
                      <th className="px-4 py-3 text-right font-bold text-purple-950">결제금액</th>
                      <th className="px-4 py-3 text-center font-bold text-purple-950">결제일시</th>
                      <th className="px-4 py-3 text-center font-bold text-purple-950">테스트 여부</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-100">
                    {filteredPayments.map((pay, i) => (
                      <tr key={i} className="hover:bg-white/40 transition-colors">
                        <td className="px-4 py-3 font-mono text-[10px] text-purple-800 truncate max-w-[120px]">{pay.id}</td>
                        <td className="px-4 py-3 font-mono text-[10px] text-purple-800 truncate max-w-[150px]">{pay.orderId}</td>
                        <td className="px-4 py-3 font-semibold text-purple-950">{pay.email}</td>
                        <td className="px-4 py-3 text-purple-950 font-medium">{pay.planName}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-purple-950">₩{pay.amount.toLocaleString()}</td>
                        <td className="px-4 py-3 text-center text-purple-800 font-mono text-[10px]">
                          {new Date(pay.date).toLocaleString('ko-KR')}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                            pay.isSimulated 
                              ? 'bg-rose-50 text-rose-600 border border-rose-200' 
                              : 'bg-emerald-50 text-emerald-600 border border-emerald-200'
                          }`}>
                            {pay.isSimulated ? '모의(Simulated)' : '실제(PG)'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredPayments.length === 0 && (
                      <tr>
                        <td colSpan="7" className="text-center py-8 text-purple-800">결제 이력이 없습니다.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* 관리자 강제 탈퇴 최종 확인 모달 */}
      <AnimatePresence>
        {selectedForcedUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedForcedUser(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-md"
            ></motion.div>

            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="glass-card max-w-md w-full rounded-3xl border border-rose-100 shadow-2xl z-10 overflow-hidden flex flex-col p-6 text-start"
            >
              <h3 className="text-lg font-bold text-rose-950 font-serif mb-2 flex items-center gap-1.5">
                <ShieldAlert className="w-5 h-5 text-rose-600 animate-pulse" />
                <span>회원 강제 탈퇴 처리</span>
              </h3>
              <p className="text-purple-800 text-xs sm:text-sm leading-relaxed mb-6">
                정말로 <span className="font-semibold text-rose-700">{selectedForcedUser.email}</span> 회원을 강제 탈퇴시키겠습니까?
                <br />
                탈퇴 시 해당 유저의 로그인 계정(Auth)이 영구 삭제되며, 상태가 강제탈퇴로 변경됩니다. 이 작업은 되돌릴 수 없습니다.
              </p>
              
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setSelectedForcedUser(null)}
                  className="py-2 px-4 bg-purple-50 hover:bg-purple-100 text-purple-950 font-bold rounded-xl text-xs border border-purple-200"
                >
                  취소
                </button>
                <button
                  onClick={() => handleForceWithdraw(selectedForcedUser)}
                  disabled={withdrawLoading}
                  className="py-2 px-4 bg-gradient-to-r from-rose-500 to-red-650 hover:from-rose-600 hover:to-red-750 text-white font-bold rounded-xl text-xs border-0 shadow-md transition-all"
                >
                  {withdrawLoading ? "처리 중..." : "확인 및 강제 탈퇴"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
