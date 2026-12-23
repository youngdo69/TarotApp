import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search, Layers, Flame, Droplets, Wind, Shield, Sparkles, HelpCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

// 78장 카드 데이터 덱 생성
const majorData = [
  { 
    name: "The Fool", 
    korName: "바보", 
    keywords: "모험, 자유, 시작, 순수함", 
    engKeywords: "Adventure, Freedom, Beginning, Innocence", 
    desc: "새로운 시작과 미지의 세계를 향한 무한한 가능성을 안고 출발하는 순수한 영혼입니다.",
    engDesc: "A pure soul embarking on a journey into the unknown with infinite possibilities and a fresh start."
  },
  { 
    name: "The Magician", 
    korName: "마법사", 
    keywords: "창조, 의지, 재능, 시작", 
    engKeywords: "Creation, Willpower, Talent, Beginning", 
    desc: "자신 앞에 놓인 4원소의 도구들을 조율하여 뜻한 바를 현실로 이뤄내는 창조적 능력자입니다.",
    engDesc: "A creative builder who coordinates the tools of the four elements to turn will into reality."
  },
  { 
    name: "The High Priestess", 
    korName: "여사제", 
    keywords: "직관, 지혜, 비밀, 통찰", 
    engKeywords: "Intuition, Wisdom, Secret, Insight", 
    desc: "흑과 백의 기둥 사이에서 깊은 통찰력과 직관으로 세상을 관조하는 비밀스러운 지혜를 지녔습니다.",
    engDesc: "Possesses secretive wisdom, contemplating the world with deep insight and intuition between black and white pillars."
  },
  { 
    name: "The Empress", 
    korName: "여황제", 
    keywords: "풍요, 모성, 자연, 번영", 
    engKeywords: "Abundance, Motherhood, Nature, Prosperity", 
    desc: "대자연의 풍요로움과 생명력을 지니고 있으며, 아낌없이 베풀고 키워내는 모성적 에너지입니다.",
    engDesc: "Embodies the abundance and life force of mother nature, representing maternal energy that gives and nurtures generously."
  },
  { 
    name: "The Emperor", 
    korName: "황제", 
    keywords: "권위, 질서, 통제, 안정", 
    engKeywords: "Authority, Order, Control, Stability", 
    desc: "굳건한 왕좌에 앉아 규칙과 규율을 정하고, 안정적인 세상을 구축하며 책임지는 지도자입니다.",
    engDesc: "A leader who sits on a firm throne, sets rules and discipline, builds a stable world, and takes responsibility."
  },
  { 
    name: "The Hierophant", 
    korName: "교황", 
    keywords: "전통, 교육, 인도, 자비", 
    engKeywords: "Tradition, Education, Guidance, Mercy", 
    desc: "정신적 질서와 가르침을 통해 사람들을 올바른 방향으로 이끌고 조언해 주는 스승입니다.",
    engDesc: "A spiritual teacher who guides and advises people in the right direction through order and teachings."
  },
  { 
    name: "The Lovers", 
    korName: "연인", 
    keywords: "사랑, 조화, 선택, 결합", 
    engKeywords: "Love, Harmony, Choice, Alignment", 
    desc: "천사의 축복 속에 사랑과 조화를 나누며, 삶에서 중요한 선택과 가치관의 일치를 나타냅니다.",
    engDesc: "Shares love and harmony under the blessing of an angel, representing important choices and alignment of values in life."
  },
  { 
    name: "The Chariot", 
    korName: "전차", 
    keywords: "승리, 진격, 통제, 의지", 
    engKeywords: "Victory, Progress, Control, Willpower", 
    desc: "서로 다른 성향의 두 스핑크스를 한 방향으로 조율하여 장애물을 돌파하는 굳건한 투지입니다.",
    engDesc: "A firm willpower that breaks through obstacles by coordinating two sphinxes of different natures in one direction."
  },
  { 
    name: "Strength", 
    korName: "힘", 
    keywords: "용기, 인내, 내면의 힘, 포용", 
    engKeywords: "Courage, Patience, Inner Strength, Compassion", 
    desc: "물리적 압박이 아닌 부드럽고 따뜻한 내면의 힘과 인내력으로 사나운 사자를 유순하게 길들입니다.",
    engDesc: "Tames a wild lion gently, not by physical pressure but by soft, warm inner strength and patience."
  },
  { 
    name: "The Hermit", 
    korName: "은둔자", 
    keywords: "사색, 고독, 내적 성찰, 길잡이", 
    engKeywords: "Contemplation, Solitude, Inner Reflection, Guide", 
    desc: "어둠 속에서 등불을 켜고 자신만의 깊은 내면과 진리를 탐구하는 고요한 길잡이입니다.",
    engDesc: "A quiet guide who lights a lamp in the dark to explore his own deep inner self and truth."
  },
  { 
    name: "Wheel of Fortune", 
    korName: "운명의 수레바퀴", 
    keywords: "운명, 변화, 전환점, 순환", 
    engKeywords: "Destiny, Change, Turning Point, Cycle", 
    desc: "돌고 도는 수레바퀴처럼 삶의 흐름이 변하고 있음을 암시하며 뜻밖의 기회와 터닝포인트를 뜻합니다.",
    engDesc: "Implies that the flow of life is changing like a spinning wheel, representing unexpected opportunities and turning points."
  },
  { 
    name: "Justice", 
    korName: "정의", 
    keywords: "공정, 균형, 판단, 인과응보", 
    engKeywords: "Fairness, Balance, Judgment, Karma", 
    desc: "저울과 검을 든 채 감정에 치우치지 않고 객관적인 논리와 인과적 사실에 입각하여 명확히 판결합니다.",
    engDesc: "Holding scales and a sword, makes clear decisions based on objective logic and causal facts without bias."
  },
  { 
    name: "The Hanged Man", 
    korName: "매달린 사람", 
    keywords: "희생, 관점의 전환, 인내, 정지", 
    engKeywords: "Sacrifice, Perspective Shift, Patience, Suspension", 
    desc: "거꾸로 매달려 세상을 다른 각도로 바라보며, 더 높은 가치를 위해 스스로 기꺼이 인내하는 자입니다.",
    engDesc: "Hanging upside down to view the world from a different angle, willingly enduring for a higher value."
  },
  { 
    name: "Death", 
    korName: "죽음", 
    keywords: "종결, 해방, 새로운 시작, 변화", 
    engKeywords: "Ending, Release, New Beginning, Transition", 
    desc: "과거의 상태를 완전히 끝맺음으로써, 더 나은 시작을 위한 비옥한 토양을 다지는 대변혁입니다.",
    engDesc: "A major transformation that lays the fertile ground for a better start by completely ending past states."
  },
  { 
    name: "Temperance", 
    korName: "절제", 
    keywords: "조화, 균형, 중용, 소통", 
    engKeywords: "Harmony, Balance, Moderation, Flow", 
    desc: "두 잔의 물을 안정적으로 교류하며 극단에 치우치지 않고 평화롭고 원활한 흐름을 조율해 냅니다.",
    engDesc: "Coordinates a peaceful and smooth flow without leaning to extremes by stably exchanging water between two cups."
  },
  { 
    name: "The Devil", 
    korName: "악마", 
    keywords: "속박, 욕망, 집착, 물질주의", 
    engKeywords: "Bondage, Desire, Obsession, Materialism", 
    desc: "순간의 쾌락이나 타성에 젖어 스스로 사슬에 묶인 채 벗어나지 못하는 어두운 물질적 집착입니다.",
    engDesc: "A dark material obsession where one is bound by chains of temporary pleasure or inertia, unable to escape."
  },
  { 
    name: "The Tower", 
    korName: "탑", 
    keywords: "붕괴, 갑작스러운 변화, 파괴, 해방", 
    engKeywords: "Collapse, Sudden Change, Destruction, Liberation", 
    desc: "벼락을 맞아 무너지는 탑처럼 허상에 불과했던 껍데기가 깨져나가고 겪게 되는 예기치 못한 격변입니다.",
    engDesc: "An unexpected upheaval where illusions crumble like a tower struck by lightning, breaking the outer shell."
  },
  { 
    name: "The Star", 
    korName: "별", 
    keywords: "희망, 영감, 치유, 낙천주의", 
    engKeywords: "Hope, Inspiration, Healing, Optimism", 
    desc: "어두운 밤을 지나 쏟아지는 별빛처럼, 상처받은 마음을 정화하고 다가올 미래에 희망을 품습니다.",
    engDesc: "Purifies a wounded heart and holds hope for the coming future, like starlight pouring after a dark night."
  },
  { 
    name: "The Moon", 
    korName: "달", 
    keywords: "불안, 환상, 직관, 모호함", 
    engKeywords: "Anxiety, Illusion, Intuition, Ambiguity", 
    desc: "시시각각 변하는 밤하늘의 달빛처럼 안개 속을 걷는 불안한 마음과 무의식적인 직관을 상징합니다.",
    engDesc: "Symbolizes an anxious heart walking through fog and unconscious intuition, like changing moonlight in the night sky."
  },
  { 
    name: "The Sun", 
    korName: "태양", 
    keywords: "성공, 활력, 행복, 긍정", 
    engKeywords: "Success, Vitality, Happiness, Positivity", 
    desc: "빛나는 태양 아래 해맑게 웃는 아이처럼 생명력과 기쁨으로 가득 찬 최고의 긍정적인 에너지입니다.",
    engDesc: "The ultimate positive energy filled with vitality and joy, like a child laughing brightly under the shining sun."
  },
  { 
    name: "Judgement", 
    korName: "심판", 
    keywords: "부활, 각성, 결정, 보상", 
    engKeywords: "Rebirth, Awakening, Decision, Reward", 
    desc: "하늘의 나팔 소리를 듣고 과거의 껍질을 깨고 일어나, 노력의 대가와 올바른 깨달음을 얻습니다.",
    engDesc: "Waking up and breaking past shells upon hearing the trumpet call from heaven, obtaining rewards and true awakening."
  },
  { 
    name: "The World", 
    korName: "세계", 
    keywords: "완성, 여정의 끝, 통합, 조화", 
    engKeywords: "Completion, End of Journey, Integration, Harmony", 
    desc: "하나의 커다란 주기가 완결되어 완벽한 조화를 이루고, 최종적인 성공과 행복에 도달했음을 뜻합니다.",
    engDesc: "A major cycle is finished to form perfect harmony, meaning reaching the final success and happiness."
  }
];

const suitMeta = {
  wands: { nameName: "Wands", korName: "지팡이", engElement: "Fire", element: "불", color: "text-amber-700", icon: Flame, desc: "열정, 야망, 그리고 성장의 에너지", engDesc: "Energy of passion, ambition, and growth" },
  cups: { nameName: "Cups", korName: "컵", engElement: "Water", element: "물", color: "text-blue-700", icon: Droplets, desc: "감정, 관계, 그리고 직관의 에너지", engDesc: "Energy of emotions, relationships, and intuition" },
  swords: { nameName: "Swords", korName: "검", engElement: "Air", element: "공기", color: "text-teal-700", icon: Wind, desc: "이성, 지식, 그리고 통찰과 결단의 에너지", engDesc: "Energy of reason, intellect, insight, and decisions" },
  pentacles: { nameName: "Pentacles", korName: "펜타클", engElement: "Earth", element: "흙", color: "text-emerald-700", icon: Shield, desc: "현실, 물질, 그리고 실질적인 노력의 에너지", engDesc: "Energy of reality, material things, and practical efforts" }
};

const numberKor = {
  Ace: "에이스", Two: "2", Three: "3", Four: "4", Five: "5", Six: "6", Seven: "7", Eight: "8", Nine: "9", Ten: "10",
  Page: "소년", Knight: "기사", Queen: "여왕", King: "왕"
};

const numberEng = {
  Ace: "Ace", Two: "Two", Three: "Three", Four: "Four", Five: "Five", Six: "Six", Seven: "Seven", Eight: "Eight", Nine: "Nine", Ten: "Ten",
  Page: "Page", Knight: "Knight", Queen: "Queen", King: "King"
};

const minorKeywords = {
  wands: {
    Ace: "열정의 시작, 영감, 새로운 프로젝트",
    Two: "미래 계획, 결정의 순간, 전망",
    Three: "협력, 무역, 성장의 첫 단계",
    Four: "축제, 평화, 안정, 안식처",
    Five: "경쟁, 갈등, 투쟁, 사소한 소동",
    Six: "승리, 영광, 대중의 인정, 리더십",
    Seven: "방어, 도전 극복, 신념 지키기",
    Eight: "신속한 진행, 기쁜 소식, 빠른 변화",
    Nine: "경계, 버팀, 최후의 저항",
    Ten: "과중한 짐, 무거운 책임, 과부하",
    Page: "호기심, 열정적인 제안, 모험적인 시작",
    Knight: "추진력, 거침없는 돌진, 열정적인 열의",
    Queen: "자신감, 매력적인 매호, 활력적이고 따뜻함",
    King: "카리스마, 노련한 성취, 사업가적 리더십"
  },
  cups: {
    Ace: "사랑과 감정의 넘침, 새로운 관계",
    Two: "사랑의 결합, 소통, 아름다운 파트너십",
    Three: "우정, 친목, 축하와 행복",
    Four: "무기력, 권태, 새로운 제안의 거부",
    Five: "실망, 상실감, 남겨진 것에 집중",
    Six: "과거 추억, 보살핌, 향수, 동심",
    Seven: "환상, 유혹, 모호한 선택지",
    Eight: "마음의 정리, 감정적인 떠남, 성찰",
    Nine: "만족, 소망 달성, 정서적인 기쁨",
    Ten: "가정의 축복, 완성된 행복, 사랑의 완성",
    Page: "감수성, 새로운 상상력, 기쁜 연락",
    Knight: "로맨티스트, 마음의 전달, 매혹적인 제안",
    Queen: "깊은 공감, 섬세한 정서, 예민한 직관",
    King: "감정의 조율자, 침착한 평정심, 지혜로운 인도자"
  },
  swords: {
    Ace: "결단력, 극복, 새로운 진리, 승리",
    Two: "생각의 대치, 눈가림, 팽팽한 균형",
    Three: "이별, 마음의 큰 상처, 슬픔",
    Four: "휴식, 은신처에서의 충전, 사색",
    Five: "불명예스러운 승리, 이기적 관계, 분열",
    Six: "이동, 힘든 시간에서 벗어남, 치유",
    Seven: "기만, 책략, 회피, 혼자만의 행동",
    Eight: "속박, 무력함, 스스로 만든 감옥",
    Nine: "악몽, 지나친 걱, 불면의 밤",
    Ten: "완전한 파멸, 종결, 최악의 상태 끝",
    Page: "경계심, 냉철한 경각심, 정보 탐색",
    Knight: "돌격, 신속한 돌파, 지성적인 질주",
    Queen: "지혜, 단호한 독립심, 예리한 분석",
    King: "냉철한 카리스마, 지적 질서, 정의로운 리더십"
  },
  pentacles: {
    Ace: "물질의 시작, 기회 획득, 안정된 토대",
    Two: "균형 유지, 자금 유통, 임기응변",
    Three: "기술 제휴, 협력 연구, 성과 인정",
    Four: "인색함, 소유욕, 현재 상황에의 안주",
    Five: "어려운 재정, 외로움, 구원의 필요성",
    Six: "자선, 공정한 배분, 기부와 지원",
    Seven: "성과의 평가, 수확의 기다림, 중간 성찰",
    Eight: "성실한 노력, 기술 연마, 장인 정신",
    Nine: "독립된 풍요, 품위, 개인적 성공",
    Ten: "가문의 영광, 막대한 자산, 안정적인 전통",
    Page: "성실함, 새로운 학습 기회, 재정적 기틀",
    Knight: "책임감, 묵묵하고 안전한 전진, 신뢰성",
    Queen: "정서적 풍요, 실질적 베풂, 다정한 지원",
    King: "자산가, 성공적인 관리, 풍부한 현실적 역량"
  }
};

const minorKeywordsEng = {
  wands: {
    Ace: "Start of passion, inspiration, new project",
    Two: "Future planning, moment of decision, outlook",
    Three: "Cooperation, commerce, first stage of growth",
    Four: "Celebration, peace, stability, sanctuary",
    Five: "Competition, conflict, struggle, minor commotion",
    Six: "Victory, glory, public recognition, leadership",
    Seven: "Defense, overcoming challenges, protecting beliefs",
    Eight: "Rapid progress, good news, fast changes",
    Nine: "Vigilance, holding out, final resistance",
    Ten: "Heavy burden, massive responsibility, overload",
    Page: "Curiosity, passionate proposal, adventurous start",
    Knight: "Drive, headlong rush, passionate enthusiasm",
    Queen: "Confidence, attractiveness, vital and warm",
    King: "Charisma, seasoned achievement, entrepreneurial leadership"
  },
  cups: {
    Ace: "Overflow of love and emotion, new relationships",
    Two: "Union of love, communication, beautiful partnership",
    Three: "Friendship, socializing, celebration and happiness",
    Four: "Apathy, boredom, rejection of new proposals",
    Five: "Disappointment, sense of loss, focusing on what is left",
    Six: "Past memories, caring, nostalgia, childhood",
    Seven: "Illusions, temptation, vague choices",
    Eight: "Clearing mind, emotional departure, reflection",
    Nine: "Satisfaction, wish fulfillment, emotional joy",
    Ten: "Family blessing, completed happiness, union of love",
    Page: "Sensitivity, new imagination, pleasant contact",
    Knight: "Romanticist, delivery of heart, charming proposal",
    Queen: "Deep empathy, delicate emotion, sharp intuition",
    King: "Emotional mediator, calm composure, wise guide"
  },
  swords: {
    Ace: "Determination, overcoming, new truth, victory",
    Two: "Stalemate of thoughts, blindfold, tight balance",
    Three: "Separation, deep heart wound, sorrow",
    Four: "Rest, recharging in sanctuary, contemplation",
    Five: "Dishonorable victory, selfish relationships, division",
    Six: "Movement, escaping hard times, healing",
    Seven: "Deception, strategy, evasion, acting alone",
    Eight: "Bound, helplessness, self-made prison",
    Nine: "Nightmare, excessive worry, sleepless night",
    Ten: "Complete ruin, ending, worst state finished",
    Page: "Vigilance, cool alertness, information seeking",
    Knight: "Charge, rapid breakthrough, intellectual rush",
    Queen: "Wisdom, firm independence, sharp analysis",
    King: "Cold charisma, intellectual order, righteous leadership"
  },
  pentacles: {
    Ace: "Start of material, obtaining opportunity, stable base",
    Two: "Maintaining balance, fund circulation, adaptation",
    Three: "Technical alliance, collaborative research, recognition",
    Four: "Stinginess, possessiveness, settling in current state",
    Five: "Difficult finance, loneliness, need for rescue",
    Six: "Charity, fair distribution, donation and support",
    Seven: "Evaluation of results, waiting for harvest, mid-reflection",
    Eight: "Diligent effort, skill refinement, craftsmanship",
    Nine: "Independent abundance, dignity, personal success",
    Ten: "Family glory, vast assets, stable tradition",
    Page: "Diligence, new learning opportunity, financial basis",
    Knight: "Responsibility, quiet and safe progress, reliability",
    Queen: "Emotional abundance, practical giving, warm support",
    King: "Wealthy person, successful management, rich practical capability"
  }
};

// 78장 리스트 통합 빌더
const tarotCards = (() => {
  const list = [];
  
  // 1. 메이저 22장
  majorData.forEach((card, i) => {
    list.push({
      id: i + 1,
      name: card.name,
      korName: card.korName,
      type: "major",
      suit: null,
      keywords: card.keywords,
      engKeywords: card.engKeywords,
      desc: card.desc,
      engDesc: card.engDesc,
      frontImage: `/images/tarot-front-${i + 1}.jpg`
    });
  });

  // 2. 마이너 56장 (Wands, Cups, Swords, Pentacles 순)
  const suits = ["wands", "cups", "swords", "pentacles"];
  const ranks = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];
  
  let currentId = 23; // 22번은 Ace of Wands (인덱스 22, 1-based ID 23)
  
  suits.forEach(suit => {
    ranks.forEach(rank => {
      const name = `${rank} of ${suitMeta[suit].nameName}`;
      const korName = `${suitMeta[suit].korName} ${numberKor[rank]}`;
      const keywords = minorKeywords[suit][rank];
      const engKeywords = minorKeywordsEng[suit][rank];
      const desc = `${suitMeta[suit].korName}의 기운을 받아 ${numberKor[rank]}가 상징하는 ${keywords.split(',')[0]}를 현실에 펼치는 카드입니다.`;
      const engDesc = `A card that unfolds the ${engKeywords.split(',')[0].toLowerCase()} in reality under the energy of ${suitMeta[suit].nameName}, representing the ${numberEng[rank]}.`;
      
      list.push({
        id: currentId,
        name: name,
        korName: korName,
        type: "minor",
        suit: suit,
        keywords: keywords,
        engKeywords: engKeywords,
        desc: desc,
        engDesc: engDesc,
        frontImage: `/images/tarot-front-${currentId}.jpg`
      });
      currentId++;
    });
  });

  return list;
})();

function CardsGallery() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all"); // all, major, minor, wands, cups, swords, pentacles
  const [selectedCard, setSelectedCard] = useState(null);
  const { language, t } = useLanguage();

  const isEng = language === 'en';

  // 필터링 및 검색
  const filteredCards = useMemo(() => {
    return tarotCards.filter(card => {
      // 탭 필터링
      if (activeTab === "major" && card.type !== "major") return false;
      if (activeTab === "minor" && card.type !== "minor") return false;
      if (["wands", "cups", "swords", "pentacles"].includes(activeTab) && card.suit !== activeTab) return false;
      
      // 검색어 필터링
      if (searchTerm) {
        const lowerSearch = searchTerm.toLowerCase();
        return (
          card.name.toLowerCase().includes(lowerSearch) ||
          card.korName.includes(searchTerm) ||
          card.keywords.includes(searchTerm) ||
          card.engKeywords.toLowerCase().includes(lowerSearch)
        );
      }
      return true;
    });
  }, [activeTab, searchTerm]);

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 md:px-8 bg-pastel-cosmic relative overflow-visible">
      {/* 귀여운 아기 천사 이미지 배치 - 중앙 상단 정렬 및 엇박자 애니메이션 */}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 flex space-x-8 md:space-x-16 pointer-events-none z-10">
        <div className="w-16 h-16 md:w-24 md:h-24 animate-angel-1">
          <img src="/images/cute-angel-1.png" className="angel-avatar w-full h-full object-contain" alt="Angel 1" />
        </div>
        <div className="w-16 h-16 md:w-24 md:h-24 animate-angel-2">
          <img src="/images/cute-angel-2.png" className="angel-avatar w-full h-full object-contain" alt="Angel 2" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        
        {/* 상단 네비게이션 & 제목 */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <button
              onClick={() => navigate('/cards')}
              className="inline-flex items-center space-x-2 text-purple-800 hover:text-purple-950 font-semibold transition-colors bg-transparent border-0 mb-2 p-0"
            >
              <ArrowLeft className="w-4 h-4 text-purple-800" />
              <span className="text-sm">{t('backToGuide')}</span>
            </button>
            <h1 className="text-3xl font-serif text-gold-cosmic tracking-widest flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-amber-600 animate-pulse" />
              {t('cardsGalleryTitle')}
            </h1>
          </div>

          <button
            onClick={() => navigate('/')}
            className="py-2.5 px-6 border border-[#FF6B6B]/45 hover:bg-[#FF6B6B]/10 text-[#FF6B6B] font-semibold rounded-xl transition-all text-sm w-fit self-start md:self-auto bg-transparent"
          >
            {isEng ? "Go Home" : "홈으로 돌아가기"}
          </button>
        </div>

        {/* 검색 및 필터 헤더 */}
        <div className="glass-card p-6 mb-8 border border-purple-100">
          <div className="flex flex-col lg:flex-row gap-4 items-center justify-between">
            {/* 검색창 */}
            <div className="relative w-full lg:max-w-md">
              <input
                type="text"
                placeholder={t('searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-input border border-purple-200 text-purple-950 placeholder-purple-400/80 text-sm focus:outline-none"
              />
              <Search className="w-5 h-5 text-purple-600 absolute left-3 top-3.5" />
            </div>

            {/* 필터 탭 */}
            <div className="flex flex-wrap gap-2 w-full lg:w-auto">
              <button
                onClick={() => setActiveTab("all")}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border ${
                  activeTab === "all"
                    ? "bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-500/20"
                    : "bg-white/60 text-purple-800 border-purple-200 hover:bg-purple-50"
                }`}
              >
                {t('tabAll')}
              </button>
              <button
                onClick={() => setActiveTab("major")}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1 ${
                  activeTab === "major"
                    ? "bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-500/20"
                    : "bg-white/60 text-purple-800 border-purple-200 hover:bg-purple-50"
                }`}
              >
                <Layers className="w-3 h-3 text-amber-500" />
                {t('tabMajor')}
              </button>
              <button
                onClick={() => setActiveTab("minor")}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all border ${
                  activeTab === "minor"
                    ? "bg-purple-600 text-white border-purple-400 shadow-md shadow-purple-500/20"
                    : "bg-white/60 text-purple-800 border-purple-200 hover:bg-purple-50"
                }`}
              >
                {t('tabMinor')}
              </button>
              <span className="w-px bg-purple-200 self-stretch my-1 hidden sm:inline"></span>
              <button
                onClick={() => setActiveTab("wands")}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1 ${
                  activeTab === "wands"
                    ? "bg-amber-600 text-white border-amber-500 shadow-md shadow-amber-500/20"
                    : "bg-white/60 text-amber-700 border-purple-200 hover:bg-purple-50"
                }`}
              >
                <Flame className="w-3 h-3" />
                {t('tabWands')}
              </button>
              <button
                onClick={() => setActiveTab("cups")}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1 ${
                  activeTab === "cups"
                    ? "bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-500/20"
                    : "bg-white/60 text-blue-700 border-purple-200 hover:bg-purple-50"
                }`}
              >
                <Droplets className="w-3 h-3" />
                {t('tabCups')}
              </button>
              <button
                onClick={() => setActiveTab("swords")}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1 ${
                  activeTab === "swords"
                    ? "bg-teal-600 text-white border-teal-500 shadow-md shadow-teal-500/20"
                    : "bg-white/60 text-teal-700 border-purple-200 hover:bg-purple-50"
                }`}
              >
                <Wind className="w-3 h-3" />
                {t('tabSwords')}
              </button>
              <button
                onClick={() => setActiveTab("pentacles")}
                className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1 ${
                  activeTab === "pentacles"
                    ? "bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/20"
                    : "bg-white/60 text-emerald-700 border-purple-200 hover:bg-purple-50"
                }`}
              >
                <Shield className="w-3 h-3" />
                {t('tabPentacles')}
              </button>
            </div>
          </div>
        </div>

        {/* 결과 수수료 */}
        <div className="text-sm text-purple-800 mb-6 font-semibold font-mono pl-2">
          {t('searchResultCount', { count: filteredCards.length })}
        </div>

        {/* 카드 그리드 */}
        {filteredCards.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {filteredCards.map((card) => {
              const IconComp = card.suit ? suitMeta[card.suit].icon : Layers;
              const metaColor = card.suit ? suitMeta[card.suit].color : "text-purple-700";
              const currentKeywords = isEng ? card.engKeywords : card.keywords;

              return (
                <div
                  key={card.id}
                  onClick={() => setSelectedCard(card)}
                  className="glass-card border border-purple-100 p-3 flex flex-col justify-between cursor-pointer tarot-card-hover hover:border-purple-350/40"
                >
                  <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-purple-50 mb-3 group border border-purple-100">
                    <img
                      src={card.frontImage}
                      alt={card.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?q=80&w=300&auto=format&fit=crop"; // 카드 폴백 이미지
                      }}
                    />
                    <div className="absolute top-2 right-2 p-1 bg-white/70 backdrop-blur-sm rounded-md border border-purple-100">
                      <IconComp className={`w-3.5 h-3.5 ${metaColor}`} />
                    </div>
                  </div>

                  <div>
                    <div className="text-[10px] text-purple-800 font-semibold font-mono tracking-wider mb-0.5 flex justify-between items-center">
                      <span>No. {card.id - 1}</span>
                      <span className="capitalize">{card.type}</span>
                    </div>
                    <h3 className="text-sm font-bold text-purple-950 mb-1 truncate">{isEng ? card.name : card.korName}</h3>
                    <p className="text-[11px] text-purple-800 truncate font-light font-mono">{isEng ? "" : card.name}</p>
                    <div className="mt-2 pt-2 border-t border-purple-100 flex flex-wrap gap-1">
                      {currentKeywords.split(',').slice(0, 2).map((kw, i) => (
                        <span key={i} className="text-[9px] bg-purple-50 text-purple-900 px-1.5 py-0.5 rounded border border-purple-200 font-semibold">
                          {kw.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="glass-card p-12 text-center border border-purple-100">
            <HelpCircle className="w-12 h-12 text-purple-600 mx-auto mb-4 animate-bounce" />
            <h3 className="text-lg font-bold text-purple-950 mb-2 font-serif">{t('noMatchCards')}</h3>
            <p className="text-purple-800 text-sm">{t('noMatchCardsDesc')}</p>
          </div>
        )}

        {/* 상세 보기 모달창 */}
        {selectedCard && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-md flex items-center justify-center p-4 z-50 animate-fadeIn">
            <div className="glass-card max-w-lg w-full p-6 relative border border-purple-100 flex flex-col md:flex-row gap-6 max-h-[90vh] overflow-y-auto">
              
              {/* 이미지 파트 */}
              <div className="w-full md:w-2/5 aspect-[2/3] max-w-[200px] mx-auto md:mx-0 rounded-xl overflow-hidden border border-purple-100 bg-purple-50">
                <img
                  src={selectedCard.frontImage}
                  alt={selectedCard.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = "https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?q=80&w=300&auto=format&fit=crop";
                  }}
                />
              </div>

              {/* 텍스트 내용 파트 */}
              <div className="flex-1 flex flex-col justify-between text-start">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-purple-800 font-mono">No. {selectedCard.id - 1}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider ${
                      selectedCard.type === 'major' ? 'bg-purple-100 text-amber-700 border border-purple-200' : 'bg-purple-50 text-purple-900 border border-purple-200'
                    }`}>
                      {selectedCard.type}
                    </span>
                  </div>
                  
                  <h2 className="text-xl font-bold text-purple-950 font-serif mb-1">{isEng ? selectedCard.name : selectedCard.korName}</h2>
                  <p className="text-xs text-purple-800 font-mono mb-4 border-b border-purple-100 pb-2">{isEng ? "" : selectedCard.name}</p>

                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-amber-750 mb-1.5 font-serif">{t('majorKeywords')}</h4>
                    <div className="flex flex-wrap gap-1.5">
                      {(isEng ? selectedCard.engKeywords : selectedCard.keywords).split(',').map((kw, i) => (
                        <span key={i} className="text-xs bg-purple-50 text-purple-950 px-2 py-0.5 rounded-md border border-purple-200">
                          {kw.trim()}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mb-4">
                    <h4 className="text-xs font-semibold text-amber-750 mb-1 font-serif">{t('cardSymbolInterpretation')}</h4>
                    <p className="text-purple-950 text-xs md:text-sm leading-relaxed font-light">{isEng ? selectedCard.engDesc : selectedCard.desc}</p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedCard(null)}
                  className="w-full py-2.5 bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] hover:from-[#FF5252] hover:to-[#FF7A3B] text-white font-bold rounded-xl border-0 transition-all text-xs tracking-wider shadow-lg shadow-orange-500/10"
                >
                  {t('closeBtn')}
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}

export default CardsGallery;
