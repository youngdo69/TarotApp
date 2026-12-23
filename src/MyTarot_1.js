import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import jsPDF from "jspdf";
import 'bootstrap/dist/css/bootstrap.min.css'
import { Button as BsButton, Form, InputGroup, Card as BsCard, Container, Row, Col, Badge, Modal } from 'react-bootstrap';
import { getTarotReadingAPI, determineCardCountAPI, getFollowUpReadingAPI, getUserProfile } from "./firebase";
import { useAuth } from "./context/AuthContext";
import { useLanguage } from "./context/LanguageContext";
import { Globe } from "lucide-react";
import { useNavigate } from "react-router-dom";

const tarotNames = [
  "The Fool", "The Magician", "The High Priestess", "The Empress", "The Emperor",
  "The Hierophant", "The Lovers", "The Chariot", "Strength", "The Hermit",
  "Wheel of Fortune", "Justice", "The Hanged Man", "Death", "Temperance",
  "The Devil", "The Tower", "The Star", "The Moon", "The Sun",
  "Judgement", "The World",
  "Ace of Wands", "Two of Wands", "Three of Wands", "Four of Wands", "Five of Wands",
  "Six of Wands", "Seven of Wands", "Eight of Wands", "Nine of Wands", "Ten of Wands",
  "Page of Wands", "Knight of Wands", "Queen of Wands", "King of Wands",
  "Ace of Cups", "Two of Cups", "Three of Cups", "Four of Cups", "Five of Cups",
  "Six of Cups", "Seven of Cups", "Eight of Cups", "Nine of Cups", "Ten of Cups",
  "Page of Cups", "Knight of Cups", "Queen of Cups", "King of Cups",
  "Ace of Swords", "Two of Swords", "Three of Swords", "Four of Swords", "Five of Swords",
  "Six of Swords", "Seven of Swords", "Eight of Swords", "Nine of Swords", "Ten of Swords",
  "Page of Swords", "Knight of Swords", "Queen of Swords", "King of Swords",
  "Ace of Pentacles", "Two of Pentacles", "Three of Pentacles", "Four of Pentacles", "Five of Pentacles",
  "Six of Pentacles", "Seven of Pentacles", "Eight of Pentacles", "Nine of Pentacles", "Ten of Pentacles",
  "Page of Pentacles", "Knight of Pentacles", "Queen of Pentacles", "King of Pentacles"
];

const tarotDeck = Array.from({ length: 78 }).map((_, i) => ({
  id: `card_${i}`,
  name: tarotNames[i],
  backImage: "/images/tarot-back.png",
  frontImage: `/images/tarot-front-${i + 1}.jpg`
}));

const fetchTarotInterpretation = async (cards, question, locale) => {
  try {
    const response = await getTarotReadingAPI({ selectedCards: cards, question, locale });
    const interpretationText = response?.data?.interpretation || "";
    
    // 서버가 200 응답으로 로그인 필요 텍스트를 돌려주는 예외 케이스 처리
    if (interpretationText.includes("로그인") || interpretationText.includes("Authentication") || interpretationText.includes("unauthenticated")) {
      return { success: false, isAuthError: true, message: interpretationText };
    }

    return { success: true, data: interpretationText };
  } catch (error) {
    console.error('Error fetching tarot interpretation:', error);
    
    // 객체/스트링 포함 모든 에러 정보를 안전하게 직렬화
    let fullErrStr = "";
    try {
      fullErrStr = [
        error?.code,
        error?.message,
        error?.details,
        typeof error === 'object' ? JSON.stringify(error) : String(error)
      ].filter(Boolean).join(" ");
    } catch (e) {
      fullErrStr = String(error || "");
    }

    const lowerStr = fullErrStr.toLowerCase();

    // 로그인이 필요한 에러 패턴 체크 (모든 형태의 문자열 및 코드 검사)
    const isAuth =
      error?.code === 'unauthenticated' ||
      error?.code === 'functions/unauthenticated' ||
      String(error?.code || '').startsWith('auth/') ||
      lowerStr.includes('로그인') ||
      lowerStr.includes('authentication') ||
      lowerStr.includes('unauthenticated') ||
      lowerStr.includes('auth');

    if (isAuth) {
      return { success: false, isAuthError: true, message: fullErrStr };
    }

    // 이메일 인증이 필요한 경우
    const isEmailVerify =
      lowerStr.includes('이메일') ||
      lowerStr.includes('인증') ||
      lowerStr.includes('verify') ||
      lowerStr.includes('email');

    if (isEmailVerify) {
      return { success: false, isEmailVerificationRequired: true, message: fullErrStr };
    }

    // 쿠폰 부족 등 비즈니스 예외인 경우
    if (error?.code === 'failed-precondition' || lowerStr.includes('쿠폰') || lowerStr.includes('coupon') || lowerStr.includes('조언') || lowerStr.includes('advice')) {
      return { success: true, data: error?.message || fullErrStr };
    }

    // 일반 네트워크/시스템 에러 발생 시 (에러 메시지 문자열에 '로그인'이 노출되지 않도록 안전 처리)
    return {
      success: false,
      isGeneralError: true,
      data: locale === 'en'
        ? "An error occurred while fetching the tarot interpretation. Please try again later."
        : "타로 해석을 가져오는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."
    };
  }
};

const determineCardCount = async (question, locale) => {
  try {
    const response = await determineCardCountAPI({ question, locale });
    return response.data.cardCount;
  } catch (error) {
    console.error('Error determining card count:', error);
    return 3;
  }
};

export default function MyTarot() {
  const navigate = useNavigate();
  const { user, checkEmailVerification, resendVerificationEmail } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [selectedCards, setSelectedCards] = useState([]);
  const [showResult, setShowResult] = useState(false);
  const [started, setStarted] = useState(false);
  const [questionSubmitted, setQuestionSubmitted] = useState(false);
  const [question, setQuestion] = useState("");
  const [listening, setListening] = useState(false);
  const [gptResponse, setGptResponse] = useState("");
  const [enResponse, setEnResponse] = useState(""); // 영문 해석 별도 저장용
  const [readingLanguage, setReadingLanguage] = useState("ko"); // 해석 렌더링 언어 상태
  const [isLoading, setIsLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [isQuestionLoading, setIsQuestionLoading] = useState(false);
  const [maxSelectable, setMaxSelectable] = useState(3);

  // 추가 질문 및 과금 관련 상태 추가
  const [followUpCount, setFollowUpCount] = useState(0);
  const [chatHistory, setChatHistory] = useState([]); // { role, content, contentEn? } 구조로 확장 가능
  const [isFollowUpMode, setIsFollowUpMode] = useState(false);
  const [tempFollowUpQuestion, setTempFollowUpQuestion] = useState("");
  const [waitingForExtraCard, setWaitingForExtraCard] = useState(false);
  const [showBillingModal, setShowBillingModal] = useState(false);
  const [showLoginRequiredModal, setShowLoginRequiredModal] = useState(false);
  const [showEmailVerificationRequiredModal, setShowEmailVerificationRequiredModal] = useState(false);
  const [showCouponRequiredModal, setShowCouponRequiredModal] = useState(false);
  const [isCheckingVerification, setIsCheckingVerification] = useState(false);
  const [isFollowUpLoading, setIsFollowUpLoading] = useState(false);

  // 전역 언어 설정이 바뀔 때 해석 렌더링 언어도 동기화
  useEffect(() => {
    setReadingLanguage(language);
  }, [language]);

  // chatHistory, gptResponse 또는 enResponse에 로그인/이메일 인증 필요 문구가 감지되면 결과 화면 대신 안내 팝업을 즉시 오픈
  useEffect(() => {
    const isEmailVerifyErr = (text) => text && (text.includes("이메일") || text.includes("인증") || text.includes("email") || text.includes("verify"));

    const hasAuthErrInHistory = chatHistory.some(turn => 
      turn.content?.includes("로그인") || 
      turn.contentEn?.includes("Authentication") ||
      turn.content?.includes("unauthenticated")
    );
    const hasEmailErrInHistory = chatHistory.some(turn => isEmailVerifyErr(turn.content) || isEmailVerifyErr(turn.contentEn));

    const isGptAuthErr = gptResponse && (gptResponse.includes("로그인") || gptResponse.includes("Authentication") || gptResponse.includes("unauthenticated"));
    const isEnAuthErr = enResponse && (enResponse.includes("로그인") || enResponse.includes("Authentication") || enResponse.includes("unauthenticated"));

    const isGptEmailErr = isEmailVerifyErr(gptResponse);
    const isEnEmailErr = isEmailVerifyErr(enResponse);

    if (hasEmailErrInHistory || isGptEmailErr || isEnEmailErr) {
      setGptResponse("");
      setEnResponse("");
      setChatHistory([]);
      setShowResult(false);
      setShowEmailVerificationRequiredModal(true);
    } else if (hasAuthErrInHistory || isGptAuthErr || isEnAuthErr) {
      setGptResponse("");
      setEnResponse("");
      setChatHistory([]);
      setShowResult(false);
      setShowLoginRequiredModal(true);
    }
  }, [chatHistory, gptResponse, enResponse]);

  const toggleCard = (card) => {
    if (selectedCards.find((c) => c.id === card.id)) {
      if (waitingForExtraCard) {
        // 추가 카드를 뽑는 중에는 기존에 미리 선택해 둔 카드들은 토글(취소)되지 않도록 방지
        const existingCardIndex = selectedCards.findIndex((c) => c.id === card.id);
        if (existingCardIndex < maxSelectable - 1) {
          return;
        }
      }
      setSelectedCards(selectedCards.filter((c) => c.id !== card.id));
    } else if (selectedCards.length < maxSelectable) {
      setSelectedCards([...selectedCards, card]);
    }
  };

  const startVoiceInput = () => {
    const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    recognition.lang = language === 'ko' ? 'ko-KR' : 'en-US';
    recognition.start();
    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuestion(transcript);
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
  };

  const spreadCount = 3;
  const cardsPerSpread = Math.ceil(tarotDeck.length / spreadCount);
  const spreadChunks = Array.from({ length: spreadCount }, (_, i) =>
    tarotDeck.slice(i * cardsPerSpread, (i + 1) * cardsPerSpread)
  );

  const simulateProgress = () => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 15;
      if (progress > 100) {
        progress = 100;
        clearInterval(interval);
      }
      setLoadingProgress(progress);
    }, 600);
    return interval;
  };

  // 추가 질문 처리 함수 (deductCoupon: 쿠폰 차감 여부)
  const handleFollowUpSubmit = async (deduct) => {
    if (!tempFollowUpQuestion.trim()) {
      alert(t("alertEnterQuestion"));
      return;
    }

    setIsFollowUpLoading(true);
    try {
      // 추가 질문 시에도 현재 설정된 readingLanguage 기준 locale 전달
      const response = await getFollowUpReadingAPI({
        question: tempFollowUpQuestion,
        history: chatHistory.map(turn => ({
          role: turn.role,
          // API에 전달할 때는 해당 언어에 맞는 텍스트 전달
          content: (readingLanguage === 'en' && turn.contentEn) ? turn.contentEn : turn.content
        })),
        deductCoupon: deduct,
        locale: readingLanguage
      });

      const data = response.data;
      if (data.needMoreCard) {
        alert(t("alertExtraCardDraw"));
        setWaitingForExtraCard(true);
        setMaxSelectable(selectedCards.length + 1); // 현재 선택된 카드 수 + 1
        setShowResult(false); // 카드 선택 화면으로 이동
      } else {
        // 영어 모드인 경우 영문 내용과 한글 내용을 구분해서 기록
        const newHistory = [
          ...chatHistory,
          { 
            role: "user", 
            content: readingLanguage === 'en' ? "" : tempFollowUpQuestion,
            contentEn: readingLanguage === 'en' ? tempFollowUpQuestion : ""
          },
          { 
            role: "model", 
            content: readingLanguage === 'en' ? "" : data.interpretation,
            contentEn: readingLanguage === 'en' ? data.interpretation : ""
          }
        ];
        setChatHistory(newHistory);
        if (readingLanguage === 'en') {
          setEnResponse(data.interpretation);
        } else {
          setGptResponse(data.interpretation);
        }
        setFollowUpCount(prev => prev + 1);
        setIsFollowUpMode(false);
        setTempFollowUpQuestion("");
      }
    } catch (error) {
      console.error("추가 질문 처리 오류:", error);
      alert(t("alertFollowUpError") + error.message);
    } finally {
      setIsFollowUpLoading(false);
    }
  };

  // 추가 카드를 뽑은 후 최종 답변을 요청하는 함수
  const handleFollowUpWithExtraCard = async () => {
    if (selectedCards.length !== maxSelectable) return;
    const additionalCard = selectedCards[selectedCards.length - 1]; // 마지막 추가 카드

    setIsFollowUpLoading(true);
    try {
      const response = await getFollowUpReadingAPI({
        question: tempFollowUpQuestion,
        history: chatHistory.map(turn => ({
          role: turn.role,
          content: (readingLanguage === 'en' && turn.contentEn) ? turn.contentEn : turn.content
        })),
        additionalCard: {
          id: additionalCard.id,
          name: additionalCard.name,
          frontImage: additionalCard.frontImage
        },
        deductCoupon: false,
        locale: readingLanguage
      });

      const data = response.data;
      const turnQuestion = readingLanguage === 'en'
        ? `${tempFollowUpQuestion} (Extra Card: ${additionalCard.name})`
        : `${tempFollowUpQuestion} (추가 카드: ${additionalCard.name})`;
      
      const newHistory = [
        ...chatHistory,
        { 
          role: "user", 
          content: readingLanguage === 'en' ? "" : turnQuestion,
          contentEn: readingLanguage === 'en' ? turnQuestion : ""
        },
        { 
          role: "model", 
          content: readingLanguage === 'en' ? "" : data.interpretation,
          contentEn: readingLanguage === 'en' ? data.interpretation : ""
        }
      ];
      setChatHistory(newHistory);
      if (readingLanguage === 'en') {
        setEnResponse(data.interpretation);
      } else {
        setGptResponse(data.interpretation);
      }
      setFollowUpCount(prev => prev + 1);
      setWaitingForExtraCard(false);
      setIsFollowUpMode(false);
      setTempFollowUpQuestion("");
      setShowResult(true); // 결과 화면으로 이동
    } catch (error) {
      console.error("추가 카드 리딩 오류:", error);
      alert(t("alertExtraCardError") + error.message);
    } finally {
      setIsFollowUpLoading(false);
    }
  };

  const handleFollowUpClick = () => {
    if (followUpCount === 0) {
      // 1회차 무료
      setIsFollowUpMode(true);
    } else {
      // 2회차 유료
      if (!user) {
        alert(t("alertLoginForFollowUp"));
        return;
      }
      setShowBillingModal(true);
    }
  };

  const handleBillingConfirm = () => {
    setShowBillingModal(false);
    const isPremium = user.role === 'premium';
    const couponCount = user.couponCount || 0;

    if (!isPremium && couponCount <= 0) {
      alert(t("alertInsufficientCoupons"));
      return;
    }

    setIsFollowUpMode(true);
  };

  const downloadResultAsPDF = () => {
    const targetResponse = readingLanguage === 'en' ? (enResponse || gptResponse) : gptResponse;
    if (!targetResponse) return;

    // 질문 요약으로 파일명 생성
    const safeTitle = question
      .replace(/[^\w가-힣\s]/gi, "")
      .replace(/\s+/g, "_")
      .slice(0, 20);

    const isEng = readingLanguage === 'en';
    const defaultPrefix = isEng ? "TarotReading" : "타로해석";
    const filename = `${defaultPrefix}_${safeTitle || (isEng ? "no_question" : "질문없음")}.pdf`;

    // PDF 초기화
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    // 텍스트 내용을 여러 페이지로 분할
    const splitTextIntoPages = (fullText) => {
      console.log("원본 텍스트 길이:", fullText.length);
      const MAX_LENGTH_PER_PAGE = 800;
      const pages = [];
      
      let remaining = fullText;
      while (remaining.length > 0) {
        let pageText;
        if (remaining.length <= MAX_LENGTH_PER_PAGE) {
          pageText = remaining;
          remaining = '';
        } else {
          let cutIndex = MAX_LENGTH_PER_PAGE;
          const lastNewLine = remaining.lastIndexOf('\n', MAX_LENGTH_PER_PAGE);
          const lastPeriod = remaining.lastIndexOf('. ', MAX_LENGTH_PER_PAGE);
          const lastComma = remaining.lastIndexOf(', ', MAX_LENGTH_PER_PAGE);
          
          if (lastNewLine > MAX_LENGTH_PER_PAGE * 0.7) {
            cutIndex = lastNewLine + 1;
          } else if (lastPeriod > MAX_LENGTH_PER_PAGE * 0.7) {
            cutIndex = lastPeriod + 2;
          } else if (lastComma > MAX_LENGTH_PER_PAGE * 0.7) {
            cutIndex = lastComma + 2;
          }
          
          pageText = remaining.substring(0, cutIndex);
          remaining = remaining.substring(cutIndex);
        }
        pages.push(pageText);
      }
      return pages;
    };
    
    const renderPage = (text, isFirstPage) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      canvas.width = 595;
      canvas.height = 842;
      
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      ctx.fillStyle = 'black';
      let startY = 40;
      
      if (isFirstPage) {
        ctx.font = 'bold 24px "맑은 고딕", "Malgun Gothic", sans-serif';
        ctx.fillText(isEng ? '🔮 Tarot Reading Results' : '🔮 타로 해석 결과', 40, startY);
        startY += 40;
        
        ctx.font = '16px "맑은 고딕", "Malgun Gothic", sans-serif';
        ctx.fillText(isEng ? `Question: ${question}` : `질문: ${question}`, 40, startY);
        startY += 40;
      } else {
        ctx.font = '12px "맑은 고딕", "Malgun Gothic", sans-serif';
        ctx.fillText(isEng ? 'Continued...' : '계속...', canvas.width - 80, 20);
      }
      
      ctx.font = '16px "맑은 고딕", "Malgun Gothic", sans-serif';
      
      const renderText = (text, x, y, maxWidth, lineHeight) => {
        let currentY = y;
        const lines = text.split('\n');
        
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (line.trim() === '') {
            currentY += lineHeight;
            continue;
          }
          
          let currentLine = '';
          for (let j = 0; j < line.length; j++) {
            const char = line[j];
            const testLine = currentLine + char;
            const metrics = ctx.measureText(testLine);
            
            if (metrics.width > maxWidth) {
              ctx.fillText(currentLine, x, currentY);
              currentY += lineHeight;
              currentLine = char;
            } else {
              currentLine = testLine;
            }
          }
          
          if (currentLine.trim() !== '') {
            ctx.fillText(currentLine, x, currentY);
            currentY += lineHeight;
          }
          currentY += lineHeight * 0.2;
        }
        return currentY;
      };
      
      renderText(text, 40, startY, canvas.width - 80, 24);
      return canvas.toDataURL('image/jpeg', 1.0);
    };
    
    // 전체 대화 이력 텍스트화
    let fullHistoryText = "";
    if (chatHistory && chatHistory.length > 0) {
      chatHistory.forEach((turn) => {
        if (turn.role === "user") {
          const contentText = isEng ? (turn.contentEn || turn.content) : turn.content;
          fullHistoryText += isEng ? `▶ Question: ${contentText}\n\n` : `▶ 질문: ${contentText}\n\n`;
        } else {
          const contentText = isEng ? (turn.contentEn || turn.content) : turn.content;
          fullHistoryText += isEng 
            ? `▶ Reading:\n${contentText}\n\n========================================\n\n` 
            : `▶ 해석:\n${contentText}\n\n========================================\n\n`;
        }
      });
    } else {
      fullHistoryText = targetResponse;
    }

    let textPages = splitTextIntoPages(fullHistoryText);
    
    if (textPages.length === 1 && fullHistoryText.length > 300) {
      const halfLength = Math.floor(fullHistoryText.length / 2);
      textPages = [
        fullHistoryText.substring(0, halfLength),
        fullHistoryText.substring(halfLength)
      ];
    }
    
    for (let i = 0; i < textPages.length; i++) {
      if (i > 0) {
        doc.addPage();
      }
      
      const isFirstPage = (i === 0);
      const imgData = renderPage(textPages[i], isFirstPage);
      doc.addImage(imgData, 'JPEG', 0, 0, 210, 297);
    }
    
    doc.save(filename);
    
    const alertMsg = isEng
      ? `📄 Tarot reading PDF has been saved! (Total ${textPages.length} pages)\nPlease check your Downloads folder.`
      : `📄 타로 해석 결과 PDF가 저장되었습니다! (총 ${textPages.length}페이지)\n\n다운로드 폴더에서 확인해 보세요.`;
    alert(alertMsg);
  };

  if (!started) {
    return (
      <div className="relative flex flex-col items-center min-h-screen w-full text-center px-4 overflow-hidden">
        <div className="d-flex flex-column align-items-center justify-content-center min-vh-100">
          <div className="position-relative" style={{ width: "500px", height: "700px", marginBottom: "20px" }}>
            <video
              autoPlay
              loop
              muted
              playsInline
              className="w-100 h-100 object-cover"
              style={{ boxShadow: "0 0 30px rgba(147,51,234,0.5)", border: "none" }}
            >
              <source src="/videos/winged_angel.mp4" type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          </div>

          <div className="d-flex justify-content-center align-items-center mb-3">
            <span className="display-5 me-4">🔮</span>
            <BsButton
              variant="primary"
              size="lg"
              className="py-3 px-5 shadow-lg btn-glow"
              style={{
                background: 'linear-gradient(135deg, #9333EA, #4F46E5)',
                border: '2px solid rgba(255,255,255,0.2)',
                boxShadow: '0 0 20px rgba(147,51,234,0.5)',
                transition: 'all 0.3s ease'
              }}
              onClick={() => setStarted(true)}
            >
              {t('startReadingBtn')}
            </BsButton>
            <span className="display-5 ms-4">🔮</span>
          </div>

          {/* 스플래시 화면 전용 언어 간편 토글 */}
          <div className="mt-2">
            <button
              onClick={() => setLanguage(language === 'ko' ? 'en' : 'ko')}
              className="py-2 px-4 rounded-xl border border-purple-200 text-purple-900 hover:bg-purple-100 text-xs font-bold transition-all bg-white flex items-center space-x-1.5 shadow-sm mx-auto focus:outline-none"
              style={{ minWidth: '120px', justifyContent: 'center' }}
            >
              <Globe className="w-3.5 h-3.5 text-purple-700" />
              <span>{language === 'ko' ? 'English (영어 버전)' : '한국어 (Korean)'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!questionSubmitted) {
    return (
      <Container className="py-5 min-vh-100 d-flex flex-column justify-content-center align-items-center" style={{ paddingTop: "125px" }}>
        <h2 className="display-5 font-weight-bold mb-5">{t('whatIsYourQuestion')}</h2>
        <Row className="justify-content-center w-100">
          <Col md={8} lg={6}>
            <InputGroup className="mb-4 shadow-sm" style={{ alignItems: 'stretch' }}>
              <Form.Control
                as="textarea"
                rows={3}
                placeholder={t('questionPlaceholder')}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                className="py-3 px-3 border-right-0"
                style={{
                  height: 'auto',
                  resize: 'vertical',
                  minHeight: '100px',
                  maxHeight: '300px',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  lineHeight: '1.5',
                  overflowY: 'auto'
                }}
              />
              <BsButton
                variant="outline-secondary"
                onClick={startVoiceInput}
                className="px-4 d-flex align-items-center justify-content-center"
                style={{
                  background: 'linear-gradient(135deg, #EC4899, #8B5CF6)',
                  color: 'white',
                  border: 'none',
                  boxShadow: '0 0 15px rgba(219,39,119,0.3)'
                }}
              >
                🎤
              </BsButton>
            </InputGroup>
            {listening && <p className="text-muted mb-4">{t('listening')}</p>}

            {isQuestionLoading ? (
              <div className="text-center mb-4">
                <div className="d-flex justify-content-center mb-3">
                  <div className="spinner-border text-primary" role="status" style={{ width: "3rem", height: "3rem" }}>
                    <span className="visually-hidden">Loading...</span>
                  </div>
                </div>
                <p className="lead" style={{
                  background: 'linear-gradient(135deg, #9333EA, #EC4899, #3B82F6)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  color: 'transparent',
                  fontWeight: '600',
                  fontSize: '1.6rem',
                  letterSpacing: '0.5px',
                  textShadow: '0 0 5px rgba(147, 51, 234, 0.3)',
                  fontFamily: "'Noto Serif KR', serif, 'Arial', sans-serif",
                  animation: 'pulse 2s infinite',
                  padding: '10px',
                  margin: '10px auto',
                  border: '2px solid transparent',
                  borderImage: 'linear-gradient(45deg, #9333EA, #EC4899) 1',
                  borderRadius: '10px',
                  maxWidth: '450px'
                }}>
                  {t('thinking')}
                </p>
                <style jsx>{`
                  @keyframes pulse {
                    0% { transform: scale(1); }
                    50% { transform: scale(1.05); }
                    100% { transform: scale(1); }
                  }
                `}</style>
              </div>
            ) : (
              <BsButton
                variant="primary"
                size="lg"
                className="py-3 px-5 w-50 shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
                  border: 'none',
                  boxShadow: '0 0 20px rgba(99,102,241,0.4)'
                }}
                onClick={async () => {
                  if (!question || question.trim() === "") {
                    alert(t('alertEnterQuestion'));
                    return;
                  }

                  if (!user || !user.uid) {
                    setShowLoginRequiredModal(true);
                    return;
                  }

                  if (user && !user.emailVerified && user.role !== 'admin') {
                    setShowEmailVerificationRequiredModal(true);
                    return;
                  }

                  // 1. 로딩 펄스를 켜기 전, 최신 쿠폰 갯수를 먼저 사전 검사 (무한 대기 멈춤 원천 방지)
                  let currentCoupons = user.couponCount !== undefined ? user.couponCount : 0;
                  let currentRole = user.role || 'free';

                  try {
                    const freshProfile = await getUserProfile(user.uid);
                    if (freshProfile) {
                      if (freshProfile.couponCount !== undefined) currentCoupons = freshProfile.couponCount;
                      if (freshProfile.role !== undefined) currentRole = freshProfile.role;
                    }
                  } catch (e) {
                    console.warn("Coupon pre-check error:", e);
                  }

                  const isUnlimitedUser = currentRole === 'admin' || currentRole === 'unlimited' || currentRole === 'vip';
                  
                  // 쿠폰이 0개이면 생각중 로딩을 켜지 않고 즉시 쿠폰 충전 팝업 오픈!
                  if (!isUnlimitedUser && currentCoupons <= 0) {
                    setShowCouponRequiredModal(true);
                    return;
                  }

                  // 2. 쿠폰이 1개 이상 있는 유저만 생각 중 로딩을 켜고 진행
                  setIsQuestionLoading(true);
                  try {
                    const cardCount = await determineCardCount(question, language);
                    setMaxSelectable(cardCount);
                    setQuestionSubmitted(true);
                  } catch (error) {
                    console.error("Error in question submission:", error);
                    setMaxSelectable(3);
                    setQuestionSubmitted(true);
                  } finally {
                    setIsQuestionLoading(false);
                  }
                }}
              >
                {t('submitBtn')}
              </BsButton>
            )}
          </Col>
        </Row>

        {/* 회원가입 & 로그인 필요 안내 모달 */}
        <Modal show={showLoginRequiredModal} onHide={() => setShowLoginRequiredModal(false)} centered className="border-0">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
              <span className="me-2 text-2xl">🔮</span> {t('loginRequiredForReadingTitle')}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4 text-center">
            <div className="p-3.5 bg-purple-50 border border-purple-200 rounded-3 text-purple-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
              {t('loginRequiredForReadingDesc')}
            </div>
          </Modal.Body>
          <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
            <BsButton 
              variant="primary" 
              onClick={() => {
                setShowLoginRequiredModal(false);
                navigate('/auth');
              }} 
              className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0"
              style={{ background: 'linear-gradient(135deg, #EC4899, #8B5CF6)' }}
            >
              {t('goToAuthBtn')}
            </BsButton>
            <BsButton 
              variant="outline-secondary" 
              onClick={() => setShowLoginRequiredModal(false)} 
              className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
            >
              {t('closeBtn')}
            </BsButton>
          </Modal.Footer>
        </Modal>

        {/* 이메일 인증 필요 안내 모달 */}
        <Modal show={showEmailVerificationRequiredModal} onHide={() => setShowEmailVerificationRequiredModal(false)} centered className="border-0">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
              <span className="me-2 text-2xl">✉️</span> {t('emailVerificationModalTitle')}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4 text-center">
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-3 text-rose-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
              {t('emailVerificationModalDesc')}
            </div>
          </Modal.Body>
          <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
            <BsButton 
              variant="warning" 
              disabled={isCheckingVerification}
              onClick={async () => {
                setIsCheckingVerification(true);
                try {
                  const res = await checkEmailVerification();
                  if (res.success && res.emailVerified) {
                    alert(language === 'ko' ? "🎉 이메일 인증이 성공적으로 완료되었습니다!" : "🎉 Email verification successful!");
                    setShowEmailVerificationRequiredModal(false);
                  } else {
                    alert(language === 'ko' ? "아직 이메일 인증 링크가 클릭되지 않았습니다. 수신 메일함을 다시 확인해 주세요." : "Verification link has not been clicked yet.");
                  }
                } finally {
                  setIsCheckingVerification(false);
                }
              }} 
              className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0 text-purple-950"
              style={{ background: '#F59E0B' }}
            >
              {isCheckingVerification ? t('interpretingMessage') : t('btnCheckVerification')}
            </BsButton>
            <BsButton 
              variant="outline-secondary" 
              onClick={async () => {
                const res = await resendVerificationEmail();
                alert(res.message);
              }} 
              className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
            >
              {t('btnResendVerification')}
            </BsButton>
          </Modal.Footer>
        </Modal>

        {/* 쿠폰 충전/구입 필요 안내 모달 */}
        <Modal show={showCouponRequiredModal} onHide={() => setShowCouponRequiredModal(false)} centered className="border-0">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
              <span className="me-2 text-2xl">🎟️</span> {t('couponRequiredTitle')}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4 text-center">
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-3 text-amber-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
              {t('couponRequiredDesc')}
            </div>
          </Modal.Body>
          <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
            <BsButton 
              variant="warning" 
              onClick={() => {
                setShowCouponRequiredModal(false);
                navigate('/payment');
              }} 
              className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0 text-purple-950"
              style={{ background: '#F59E0B' }}
            >
              (무료)쿠폰 구입하러 가기
            </BsButton>
            <BsButton 
              variant="outline-secondary" 
              onClick={() => setShowCouponRequiredModal(false)} 
              className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
            >
              {t('closeBtn')}
            </BsButton>
          </Modal.Footer>
        </Modal>
      </Container>
    );
  }

  if (selectedCards.length === maxSelectable && !showResult) {
    return (
      <Container className="py-5 text-center min-vh-100">
        <h2 className="display-5 font-weight-bold mb-2">{t('selectedCardsTitle')}</h2>
        <p className="text-purple-700/80 text-xs sm:text-sm font-medium mb-4">
          {t('landscapeTip')}
        </p>
        <div className="d-flex justify-content-center mb-5" style={{ marginTop: "110px", minHeight: "250px" }}>
          {selectedCards.map((card, index) => (
            <div
              key={card.id}
              className="mx-n3 transform-gpu"
              style={{
                zIndex: selectedCards.length - index,
                transform: `scale(1.2) rotate(${(index - 1) * 5}deg)`,
                transformOrigin: 'bottom center',
                transition: 'all 0.3s ease'
              }}
            >
              <motion.img
                initial={{ y: 50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: index * 0.2, duration: 0.5 }}
                src={card.frontImage}
                alt={card.name}
                className="img-fluid rounded shadow-lg"
                style={{
                  maxWidth: '150px',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
                }}
              />
            </div>
          ))}
        </div>
        <p className="lead mb-5 text-muted">{t('questionLabel')}: {question || "(no question)"}</p>
        {isLoading || isFollowUpLoading ? (
          <div className="text-center mb-5">
            <div className="d-flex justify-content-center mb-3">
              <div className="spinner-border text-success" role="status" style={{ width: "3rem", height: "3rem" }}>
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
            {isLoading && (
              <div className="progress mb-2" style={{ height: "10px", width: "300px", margin: "0 auto" }}>
                <div
                  className="progress-bar progress-bar-striped progress-bar-animated bg-success"
                  role="progressbar"
                  style={{ width: `${loadingProgress}%` }}
                  aria-valuenow={loadingProgress}
                  aria-valuemin="0"
                  aria-valuemax="100"
                ></div>
              </div>
            )}
            <p className="text-muted">
              {waitingForExtraCard ? t('tarotInterpretingFollowUp') : t('tarotInterpreting')}
            </p>
          </div>
        ) : waitingForExtraCard ? (
          <BsButton
            variant="primary"
            size="lg"
            className="py-3 px-5 shadow-lg"
            style={{
              background: 'linear-gradient(135deg, #4F46E5, #7C3AED)',
              border: 'none',
              boxShadow: '0 0 20px rgba(99,102,241,0.4)'
            }}
            onClick={handleFollowUpWithExtraCard}
          >
            {t('viewExtraTarotResult')}
          </BsButton>
        ) : (
          <BsButton
            variant="success"
            size="lg"
            className="py-3 px-5 shadow-lg"
            style={{
              background: 'linear-gradient(135deg, #10B981, #047857)',
              border: 'none',
              boxShadow: '0 0 20px rgba(16,185,129,0.4)'
            }}
            onClick={async () => {
              if (!user || !user.uid) {
                setShowLoginRequiredModal(true);
                return;
              }

              // 이메일 인증이 완료되지 않은 일반 회원의 경우 즉시 이메일 인증 팝업 오픈
              if (user && !user.emailVerified && user.role !== 'admin') {
                setShowEmailVerificationRequiredModal(true);
                return;
              }

              // 쿠폰이 0개인 일반 회원의 경우 즉시 쿠폰 구매 팝업 오픈
              let currentCoupons = user.couponCount !== undefined ? user.couponCount : 0;
              let currentRole = user.role || 'free';

              try {
                const freshProfile = await getUserProfile(user.uid);
                if (freshProfile) {
                  if (freshProfile.couponCount !== undefined) currentCoupons = freshProfile.couponCount;
                  if (freshProfile.role !== undefined) currentRole = freshProfile.role;
                }
              } catch (e) {
                console.warn("Coupon check profile fetch warning:", e);
              }

              const isUnlimitedUser = currentRole === 'admin' || currentRole === 'unlimited' || currentRole === 'vip';
              if (!isUnlimitedUser && currentCoupons <= 0) {
                setShowCouponRequiredModal(true);
                return;
              }

              setIsLoading(true);
              const progressInterval = simulateProgress();
              try {
                // 최초 요청 시 현재 language 설정에 맞게 해석 요청
                const res = await fetchTarotInterpretation(selectedCards, question, language);

                if (res.isAuthError) {
                  setShowLoginRequiredModal(true);
                  return;
                }

                if (res.isEmailVerificationRequired) {
                  setShowEmailVerificationRequiredModal(true);
                  return;
                }

                if (!res.success) {
                  const errText = String(res.data || res.message || "");
                  if (errText.includes("로그인") || errText.includes("Authentication") || errText.includes("unauthenticated")) {
                    setShowLoginRequiredModal(true);
                  } else if (errText.includes("이메일") || errText.includes("인증") || errText.includes("verify") || errText.includes("email")) {
                    setShowEmailVerificationRequiredModal(true);
                  } else {
                    alert(errText || "오류가 발생했습니다.");
                  }
                  return;
                }

                const responseText = String(res.data || "");
                if (responseText.includes("로그인") || responseText.includes("Authentication") || responseText.includes("unauthenticated")) {
                  setShowLoginRequiredModal(true);
                  return;
                }
                if (responseText.includes("이메일") || responseText.includes("인증") || responseText.includes("verify") || responseText.includes("email")) {
                  setShowEmailVerificationRequiredModal(true);
                  return;
                }

                if (language === 'en') {
                  setEnResponse(responseText);
                  setGptResponse("");
                } else {
                  setGptResponse(responseText);
                  setEnResponse("");
                }
                
                // 대화 히스토리 초기화
                setChatHistory([
                  { 
                    role: "user", 
                    content: language === 'en' ? "" : question,
                    contentEn: language === 'en' ? question : ""
                  },
                  { 
                    role: "model", 
                    content: language === 'en' ? "" : responseText,
                    contentEn: language === 'en' ? responseText : ""
                  }
                ]);
                
                setFollowUpCount(0);
                setIsFollowUpMode(false);
                setWaitingForExtraCard(false);
                setShowResult(true);
              } finally {
                clearInterval(progressInterval);
                setIsLoading(false);
                setLoadingProgress(0);
              }
            }}
          >
            {t('viewTarotResult')}
          </BsButton>
        )}

        {/* 회원가입 & 로그인 필요 안내 모달 */}
        <Modal show={showLoginRequiredModal} onHide={() => setShowLoginRequiredModal(false)} centered className="border-0">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
              <span className="me-2 text-2xl">🔮</span> {t('loginRequiredForReadingTitle')}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4 text-center">
            <div className="p-3.5 bg-purple-50 border border-purple-200 rounded-3 text-purple-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
              {t('loginRequiredForReadingDesc')}
            </div>
          </Modal.Body>
          <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
            <BsButton 
              variant="primary" 
              onClick={() => {
                setShowLoginRequiredModal(false);
                navigate('/auth');
              }} 
              className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0"
              style={{ background: 'linear-gradient(135deg, #EC4899, #8B5CF6)' }}
            >
              {t('goToAuthBtn')}
            </BsButton>
            <BsButton 
              variant="outline-secondary" 
              onClick={() => setShowLoginRequiredModal(false)} 
              className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
            >
              {t('closeBtn')}
            </BsButton>
          </Modal.Footer>
        </Modal>

        {/* 이메일 인증 필요 안내 모달 */}
        <Modal show={showEmailVerificationRequiredModal} onHide={() => setShowEmailVerificationRequiredModal(false)} centered className="border-0">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
              <span className="me-2 text-2xl">✉️</span> {t('emailVerificationModalTitle')}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4 text-center">
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-3 text-rose-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
              {t('emailVerificationModalDesc')}
            </div>
          </Modal.Body>
          <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
            <BsButton 
              variant="warning" 
              disabled={isCheckingVerification}
              onClick={async () => {
                setIsCheckingVerification(true);
                try {
                  const res = await checkEmailVerification();
                  if (res.success && res.emailVerified) {
                    alert(language === 'ko' ? "🎉 이메일 인증이 성공적으로 완료되었습니다!" : "🎉 Email verification successful!");
                    setShowEmailVerificationRequiredModal(false);
                  } else {
                    alert(language === 'ko' ? "아직 이메일 인증 링크가 클릭되지 않았습니다. 수신 메일함을 다시 확인해 주세요." : "Verification link has not been clicked yet.");
                  }
                } finally {
                  setIsCheckingVerification(false);
                }
              }} 
              className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0 text-purple-950"
              style={{ background: '#F59E0B' }}
            >
              {isCheckingVerification ? t('interpretingMessage') : t('btnCheckVerification')}
            </BsButton>
            <BsButton 
              variant="outline-secondary" 
              onClick={async () => {
                const res = await resendVerificationEmail();
                alert(res.message);
              }} 
              className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
            >
              {t('btnResendVerification')}
            </BsButton>
          </Modal.Footer>
        </Modal>

        {/* 쿠폰 충전/구입 필요 안내 모달 */}
        <Modal show={showCouponRequiredModal} onHide={() => setShowCouponRequiredModal(false)} centered className="border-0">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
              <span className="me-2 text-2xl">🎟️</span> {t('couponRequiredTitle')}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4 text-center">
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-3 text-amber-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
              {t('couponRequiredDesc')}
            </div>
          </Modal.Body>
          <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
            <BsButton 
              variant="warning" 
              onClick={() => {
                setShowCouponRequiredModal(false);
                navigate('/payment');
              }} 
              className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0 text-purple-950"
              style={{ background: '#F59E0B' }}
            >
              (무료)쿠폰 구입하러 가기
            </BsButton>
            <BsButton 
              variant="outline-secondary" 
              onClick={() => setShowCouponRequiredModal(false)} 
              className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
            >
              {t('closeBtn')}
            </BsButton>
          </Modal.Footer>
        </Modal>
      </Container>
    );
  }

  if (showResult) {
    const activeResponse = readingLanguage === 'en' ? (enResponse || gptResponse) : gptResponse;

    return (
      <Container className="py-5 text-center min-vh-100" style={{ paddingTop: "125px" }}>
        <h2 className="display-4 font-weight-bold mb-4 text-purple-700">{t('tarotResultTitle')}</h2>
        
        {/* 프로세스 중간 영어 전환용 토글 버튼 */}
        <div className="d-flex justify-content-end mb-3 max-w-4xl mx-auto w-full px-2">
          <button
            onClick={async () => {
              const targetLang = readingLanguage === 'ko' ? 'en' : 'ko';
              setReadingLanguage(targetLang);
              
              if (targetLang === 'en' && !enResponse) {
                // 영어 해석이 비어 있는 경우 API 재호출
                setIsLoading(true);
                try {
                  const res = await fetchTarotInterpretation(selectedCards, question, 'en');
                  if (res.isAuthError) {
                    setShowLoginRequiredModal(true);
                    return;
                  }
                  const response = res.data;
                  setEnResponse(response);
                  
                  // 히스토리 업데이트
                  setChatHistory(prev => {
                    const next = [...prev];
                    if (next[1] && next[1].role === 'model') {
                      next[1].contentEn = response;
                    }
                    return next;
                  });
                } finally {
                  setIsLoading(false);
                }
              } else if (targetLang === 'ko' && !gptResponse) {
                // 한글 해석이 비어 있는 경우 API 재호출
                setIsLoading(true);
                try {
                  const res = await fetchTarotInterpretation(selectedCards, question, 'ko');
                  if (res.isAuthError) {
                    setShowLoginRequiredModal(true);
                    return;
                  }
                  const response = res.data;
                  setGptResponse(response);
                  
                  // 히스토리 업데이트
                  setChatHistory(prev => {
                    const next = [...prev];
                    if (next[1] && next[1].role === 'model') {
                      next[1].content = response;
                    }
                    return next;
                  });
                } finally {
                  setIsLoading(false);
                }
              }
            }}
            className="py-2 px-4 rounded-xl border border-purple-200 text-purple-950 font-semibold text-xs transition-all bg-white hover:bg-purple-50 shadow-sm flex items-center space-x-1.5 focus:outline-none"
          >
            <Globe className="w-3.5 h-3.5 text-purple-700" />
            <span>{readingLanguage === 'ko' ? "English (영어 해석 제공)" : "한국어 해석 제공"}</span>
          </button>
        </div>

        <BsCard className="mb-5 shadow-lg bg-light bg-opacity-80 backdrop-filter backdrop-blur-sm">
          <BsCard.Body className="p-4 p-md-5">
            {isLoading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-primary mb-2" role="status"></div>
                <p className="text-muted text-sm">{t('interpretingMessage')}</p>
              </div>
            ) : chatHistory && chatHistory.length > 0 ? (
              chatHistory.map((turn, index) => {
                const turnContent = readingLanguage === 'en' ? (turn.contentEn || turn.content) : (turn.content || turn.contentEn);
                return (
                  <div 
                    key={index} 
                    className={`mb-4 p-3 rounded-3 text-start ${
                      turn.role === "user" 
                        ? "bg-purple-100 border border-purple-200 ms-auto" 
                        : "bg-white border border-gray-100 shadow-sm"
                    }`} 
                    style={{ 
                      maxWidth: turn.role === "user" ? "80%" : "100%", 
                      width: "fit-content",
                      marginLeft: turn.role === "user" ? "auto" : "0",
                      marginRight: turn.role === "user" ? "0" : "auto"
                    }}
                  >
                    <div className="fw-bold mb-1" style={{ fontSize: "0.85rem", color: turn.role === "user" ? "#7C3AED" : "#059669" }}>
                      {turn.role === "user" ? t('myQuestionLabel') : t('tarotInterpretationLabel')}
                    </div>
                    <div className="lead whitespace-pre-line" style={{ fontSize: "1.05rem", color: "#1F2937" }}>
                      {turnContent}
                    </div>
                  </div>
                );
              })
            ) : (
              <BsCard.Text className="lead text-start whitespace-pre-line">
                {activeResponse || "Loading..."}
              </BsCard.Text>
            )}

            {/* 추가 질문 입력 창 영역 */}
            {isFollowUpMode && (
              <div className="mt-5 pt-4 border-t border-purple-100 text-start">
                <h5 className="font-weight-bold mb-3 text-purple-900">{t('enterFollowUpTitle')}</h5>
                <InputGroup className="mb-3" style={{ alignItems: 'stretch' }}>
                  <Form.Control
                    as="textarea"
                    rows={2}
                    placeholder={t('followUpPlaceholder')}
                    value={tempFollowUpQuestion}
                    onChange={(e) => setTempFollowUpQuestion(e.target.value)}
                    disabled={isFollowUpLoading}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !isFollowUpLoading) {
                        e.preventDefault();
                        handleFollowUpSubmit(followUpCount > 0);
                      }
                    }}
                    className="py-2 px-3"
                    style={{
                      height: 'auto',
                      resize: 'vertical',
                      minHeight: '80px',
                      maxHeight: '250px',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      lineHeight: '1.5',
                      overflowY: 'auto'
                    }}
                  />
                  <BsButton 
                    variant="primary" 
                    onClick={() => handleFollowUpSubmit(followUpCount > 0)}
                    disabled={isFollowUpLoading}
                    className="d-flex align-items-center justify-content-center px-4"
                    style={{
                      background: 'linear-gradient(135deg, #7C3AED, #9333EA)',
                      color: 'white',
                      border: 'none'
                    }}
                  >
                    {isFollowUpLoading ? t('interpretingMessage') : t('send')}
                  </BsButton>
                </InputGroup>
              </div>
            )}
          </BsCard.Body>
        </BsCard>

        <div className="d-flex justify-content-center mt-4 px-2">
          <BsButton
            variant="warning"
            size="lg"
            className="py-3 px-3 sm:px-5 shadow-lg mx-1 sm:mx-2"
            style={{
              background: 'linear-gradient(135deg, #F59E0B, #F43F5E)',
              border: 'none',
              boxShadow: '0 0 20px rgba(245,158,11,0.4)',
              whiteSpace: 'nowrap',
              lineHeight: '1.2',
              flexShrink: 0,
              minWidth: '85px'
            }}
            onClick={() => {
              setSelectedCards([]);
              setShowResult(false);
              setQuestion("");
              setQuestionSubmitted(false);
              setGptResponse("");
              setEnResponse("");
              setChatHistory([]);
              setFollowUpCount(0);
              setIsFollowUpMode(false);
              setWaitingForExtraCard(false);
            }}
          >
            <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>{t('newReading').split(' ')[0]}</span>
            <br />
            <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>{t('newReading').split(' ')[1] || ""}</span>
          </BsButton>

          {!isFollowUpMode && (
            <BsButton
              variant="info"
              size="lg"
              className="py-3 px-3 sm:px-5 shadow-lg mx-1 sm:mx-2 text-white"
              style={{
                background: 'linear-gradient(135deg, #3B82F6, #1D4ED8)',
                border: 'none',
                boxShadow: '0 0 20px rgba(59,130,246,0.4)',
                whiteSpace: 'nowrap',
                lineHeight: '1.2',
                flexShrink: 0,
                minWidth: '85px'
              }}
              onClick={handleFollowUpClick}
              disabled={isFollowUpLoading}
            >
              <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>{t('followUpBtn').split(' ')[0]}</span>
              <br />
              <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>{t('followUpBtn').split(' ')[1] || ""}</span>
            </BsButton>
          )}

          <BsButton
            variant="secondary"
            size="lg"
            className="py-3 px-3 sm:px-5 shadow-lg mx-1 sm:mx-2"
            style={{
              whiteSpace: 'nowrap',
              lineHeight: '1.2',
              flexShrink: 0,
              minWidth: '85px'
            }}
            onClick={downloadResultAsPDF}
          >
            <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>{t('savePDF').split(' ')[0]}</span>
            <br />
            <span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>{t('savePDF').split(' ')[1] || ""}</span>
          </BsButton>
        </div>

        {/* 추가 질문 결제 알림 모달 */}
        <Modal show={showBillingModal} onHide={() => setShowBillingModal(false)} centered>
          <Modal.Header closeButton>
            <Modal.Title className="fw-bold text-purple-950 font-serif">{t('billingTitle')}</Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4 text-center">
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-3 text-rose-600 mb-3" style={{ fontSize: "1.1rem" }}>
              {t('billingDesc')}
            </div>
            <p className="text-muted" style={{ fontSize: "0.9rem" }}>
              {t('billingSub')}
            </p>
          </Modal.Body>
          <Modal.Footer className="justify-content-center">
            <BsButton variant="secondary" onClick={() => setShowBillingModal(false)} className="px-4 py-2">
              {t('billingCancel')}
            </BsButton>
            <BsButton 
              variant="primary" 
              onClick={handleBillingConfirm} 
              className="px-4 py-2"
              style={{ background: 'linear-gradient(135deg, #7C3AED, #9333EA)', border: 'none' }}
            >
              {t('billingContinue')}
            </BsButton>
          </Modal.Footer>
        </Modal>

        {/* 회원가입 & 로그인 필요 안내 모달 */}
        <Modal show={showLoginRequiredModal} onHide={() => setShowLoginRequiredModal(false)} centered className="border-0">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
              <span className="me-2 text-2xl">🔮</span> {t('loginRequiredForReadingTitle')}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4 text-center">
            <div className="p-3.5 bg-purple-50 border border-purple-200 rounded-3 text-purple-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
              {t('loginRequiredForReadingDesc')}
            </div>
          </Modal.Body>
          <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
            <BsButton 
              variant="primary" 
              onClick={() => {
                setShowLoginRequiredModal(false);
                navigate('/auth');
              }} 
              className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0"
              style={{ background: 'linear-gradient(135deg, #EC4899, #8B5CF6)' }}
            >
              {t('goToAuthBtn')}
            </BsButton>
            <BsButton 
              variant="outline-secondary" 
              onClick={() => setShowLoginRequiredModal(false)} 
              className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
            >
              {t('closeBtn')}
            </BsButton>
          </Modal.Footer>
        </Modal>

        {/* 이메일 인증 필요 안내 모달 */}
        <Modal show={showEmailVerificationRequiredModal} onHide={() => setShowEmailVerificationRequiredModal(false)} centered className="border-0">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
              <span className="me-2 text-2xl">✉️</span> {t('emailVerificationModalTitle')}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4 text-center">
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-3 text-rose-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
              {t('emailVerificationModalDesc')}
            </div>
          </Modal.Body>
          <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
            <BsButton 
              variant="warning" 
              disabled={isCheckingVerification}
              onClick={async () => {
                setIsCheckingVerification(true);
                try {
                  const res = await checkEmailVerification();
                  if (res.success && res.emailVerified) {
                    alert(language === 'ko' ? "🎉 이메일 인증이 성공적으로 완료되었습니다!" : "🎉 Email verification successful!");
                    setShowEmailVerificationRequiredModal(false);
                  } else {
                    alert(language === 'ko' ? "아직 이메일 인증 링크가 클릭되지 않았습니다. 수신 메일함을 다시 확인해 주세요." : "Verification link has not been clicked yet.");
                  }
                } finally {
                  setIsCheckingVerification(false);
                }
              }} 
              className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0 text-purple-950"
              style={{ background: '#F59E0B' }}
            >
              {isCheckingVerification ? t('interpretingMessage') : t('btnCheckVerification')}
            </BsButton>
            <BsButton 
              variant="outline-secondary" 
              onClick={async () => {
                const res = await resendVerificationEmail();
                alert(res.message);
              }} 
              className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
            >
              {t('btnResendVerification')}
            </BsButton>
          </Modal.Footer>
        </Modal>

        {/* 쿠폰 충전/구입 필요 안내 모달 */}
        <Modal show={showCouponRequiredModal} onHide={() => setShowCouponRequiredModal(false)} centered className="border-0">
          <Modal.Header closeButton className="border-0 pb-0">
            <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
              <span className="me-2 text-2xl">🎟️</span> {t('couponRequiredTitle')}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body className="py-4 text-center">
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-3 text-amber-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
              {t('couponRequiredDesc')}
            </div>
          </Modal.Body>
          <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
            <BsButton 
              variant="warning" 
              onClick={() => {
                setShowCouponRequiredModal(false);
                navigate('/payment');
              }} 
              className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0 text-purple-950"
              style={{ background: '#F59E0B' }}
            >
              (무료)쿠폰 구입하러 가기
            </BsButton>
            <BsButton 
              variant="outline-secondary" 
              onClick={() => setShowCouponRequiredModal(false)} 
              className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
            >
              {t('closeBtn')}
            </BsButton>
          </Modal.Footer>
        </Modal>
      </Container >
    );
  }

  return (
    <Container fluid className="py-4 position-relative min-vh-100 d-flex flex-column" style={{ paddingTop: "135px" }}>
      <div className="text-center mb-4 w-100" style={{ maxWidth: '1200px', margin: '0 auto' }}>
        <h2 className="display-4 font-weight-bold mb-2" style={{ color: "#1E1B4B", fontWeight: "800" }}>
          {waitingForExtraCard ? t('drawExtraCardGuide') : t('drawCardsGuide', { count: maxSelectable })}
        </h2>
        <p className="text-purple-700/80 text-xs sm:text-sm font-medium mt-1 mb-0">
          {t('landscapeTip')}
        </p>
      </div>

      <div className="flex-grow-1 d-flex flex-column align-items-center justify-content-start" style={{ marginTop: "60px" }}>
        <div className="w-100 d-flex flex-column align-items-center" style={{ maxWidth: '1200px', margin: '0 auto' }}>
          {spreadChunks.map((chunk, index) => (
            <div key={index} className="position-relative w-100 d-flex justify-content-center mb-4" style={{ height: '160px', overflow: 'visible', marginTop: index === 0 ? '0' : '0' }}>
              <div className="position-absolute d-flex align-items-center" style={{ left: '50%', transform: 'translateX(-50%)' }}>
                {chunk.map((card, i) => {
                  const isSelected = selectedCards.find((c) => c.id === card.id);
                  const cardWidth = 80;
                  const totalCards = chunk.length;
                  const cardSpacing = 20;
                  const offset = i * cardSpacing;
                  const totalSpreadWidth = (totalCards - 1) * cardSpacing;
                  const startOffset = -totalSpreadWidth / 2;

                  return (
                    <motion.div
                      key={card.id}
                      className="position-absolute cursor-pointer"
                      style={{
                        left: `${startOffset + offset}px`,
                        width: `${cardWidth}px`,
                        zIndex: isSelected ? 50 : (totalCards - i)
                      }}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{
                        opacity: 1,
                        y: isSelected ? -25 : 0,
                        transition: {
                          delay: i * 0.01,
                          type: "spring",
                          stiffness: 100
                        }
                      }}
                      whileHover={{
                        y: -15,
                        transition: { duration: 0.2 }
                      }}
                      onClick={() => toggleCard(card)}
                    >
                      <motion.div
                        className="position-relative"
                        initial={false}
                        animate={{
                          rotateY: isSelected ? 180 : 0,
                          scale: isSelected ? 1.2 : 1,
                        }}
                        transition={{ duration: 0.6, ease: "easeInOut" }}
                      >
                        <motion.img
                          src={card.backImage}
                          alt="Card Back"
                          className={`rounded shadow ${isSelected ? 'opacity-0' : 'opacity-100'}`}
                          style={{
                            width: '80px',
                            height: 'auto',
                            filter: isSelected ? 'none' : 'drop-shadow(0 4px 6px rgba(0, 0, 0, 0.5))'
                          }}
                        />
                        <motion.img
                          src={card.frontImage}
                          alt={card.name}
                          className={`rounded shadow position-absolute top-0 start-0 ${isSelected ? 'opacity-100' : 'opacity-0'}`}
                          style={{
                            width: '80px',
                            height: 'auto',
                            transform: 'rotateY(180deg)',
                            filter: 'drop-shadow(0 8px 16px rgba(0, 0, 0, 0.5))'
                          }}
                        />
                      </motion.div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedCards.length > 0 && (
        <div className="position-fixed bottom-0 start-0 end-0 d-flex justify-content-center mb-4">
          <Badge
            pill
            bg="light"
            className="px-4 py-2 shadow"
            style={{ backdropFilter: 'blur(8px)', backgroundColor: 'rgba(255,255,255,0.8)' }}
          >
            <span className="fw-bold text-dark">{t('cardsSelectedCount', { selected: selectedCards.length, max: maxSelectable })}</span>
          </Badge>
        </div>
      )}

      {/* 회원가입 & 로그인 필요 안내 모달 */}
      <Modal show={showLoginRequiredModal} onHide={() => setShowLoginRequiredModal(false)} centered className="border-0">
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
            <span className="me-2 text-2xl">🔮</span> {t('loginRequiredForReadingTitle')}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-4 text-center">
          <div className="p-3.5 bg-purple-50 border border-purple-200 rounded-3 text-purple-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
            {t('loginRequiredForReadingDesc')}
          </div>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
          <BsButton 
            variant="primary" 
            onClick={() => {
              setShowLoginRequiredModal(false);
              navigate('/auth');
            }} 
            className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0"
            style={{ background: 'linear-gradient(135deg, #EC4899, #8B5CF6)' }}
          >
            {t('goToAuthBtn')}
          </BsButton>
          <BsButton 
            variant="outline-secondary" 
            onClick={() => setShowLoginRequiredModal(false)} 
            className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
          >
            {t('closeBtn')}
          </BsButton>
        </Modal.Footer>
      </Modal>

      {/* 이메일 인증 필요 안내 모달 */}
      <Modal show={showEmailVerificationRequiredModal} onHide={() => setShowEmailVerificationRequiredModal(false)} centered className="border-0">
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
            <span className="me-2 text-2xl">✉️</span> {t('emailVerificationModalTitle')}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-4 text-center">
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-3 text-rose-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
            {t('emailVerificationModalDesc')}
          </div>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
          <BsButton 
            variant="warning" 
            disabled={isCheckingVerification}
            onClick={async () => {
              setIsCheckingVerification(true);
              try {
                const res = await checkEmailVerification();
                if (res.success && res.emailVerified) {
                  alert(language === 'ko' ? "🎉 이메일 인증이 성공적으로 완료되었습니다!" : "🎉 Email verification successful!");
                  setShowEmailVerificationRequiredModal(false);
                } else {
                  alert(language === 'ko' ? "아직 이메일 인증 링크가 클릭되지 않았습니다. 수신 메일함을 다시 확인해 주세요." : "Verification link has not been clicked yet.");
                }
              } finally {
                setIsCheckingVerification(false);
              }
            }} 
            className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0 text-purple-950"
            style={{ background: '#F59E0B' }}
          >
            {isCheckingVerification ? t('interpretingMessage') : t('btnCheckVerification')}
          </BsButton>
          <BsButton 
            variant="outline-secondary" 
            onClick={async () => {
              const res = await resendVerificationEmail();
              alert(res.message);
            }} 
            className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
          >
            {t('btnResendVerification')}
          </BsButton>
        </Modal.Footer>
      </Modal>

      {/* 쿠폰 충전/구입 필요 안내 모달 */}
      <Modal show={showCouponRequiredModal} onHide={() => setShowCouponRequiredModal(false)} centered className="border-0">
        <Modal.Header closeButton className="border-0 pb-0">
          <Modal.Title className="fw-bold text-purple-950 font-serif fs-5 d-flex align-items-center">
            <span className="me-2 text-2xl">🎟️</span> {t('couponRequiredTitle')}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="py-4 text-center">
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-3 text-amber-900 mb-2 leading-relaxed" style={{ fontSize: "1.05rem", whiteSpace: "pre-line" }}>
            {t('couponRequiredDesc')}
          </div>
        </Modal.Body>
        <Modal.Footer className="border-0 pt-0 justify-content-center flex-column flex-sm-row gap-2">
          <BsButton 
            variant="warning" 
            onClick={() => {
              setShowCouponRequiredModal(false);
              navigate('/payment');
            }} 
            className="px-4 py-2.5 fw-bold w-100 shadow-sm border-0 text-purple-950"
            style={{ background: '#F59E0B' }}
          >
            (무료)쿠폰 구입하러 가기
          </BsButton>
          <BsButton 
            variant="outline-secondary" 
            onClick={() => setShowCouponRequiredModal(false)} 
            className="px-4 py-2.5 w-100 mt-2 mt-sm-0"
          >
            {t('closeBtn')}
          </BsButton>
        </Modal.Footer>
      </Modal>
    </Container>
  );
}
