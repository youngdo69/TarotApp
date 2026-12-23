import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, Sparkles, BookOpen, Layers, Flame, Droplets, Wind, Shield } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

function CardsInfo() {
   const navigate = useNavigate();
   const { t } = useLanguage();

   return (
     <div className="min-h-screen pt-24 pb-12 px-4 md:px-8 bg-pastel-cosmic flex flex-col items-center justify-center relative overflow-visible">
       {/* 귀여운 아기 천사 이미지 배치 - 중앙 상단 정렬 및 엇박자 애니메이션 */}
       <div className="absolute top-24 left-1/2 -translate-x-1/2 flex space-x-8 md:space-x-16 pointer-events-none z-10">
         <div className="w-16 h-16 md:w-24 md:h-24 animate-angel-1">
           <img src="/images/cute-angel-1.png" className="angel-avatar w-full h-full object-contain" alt="Angel 1" />
         </div>
         <div className="w-16 h-16 md:w-24 md:h-24 animate-angel-2">
           <img src="/images/cute-angel-2.png" className="angel-avatar w-full h-full object-contain" alt="Angel 2" />
         </div>
       </div>

       <div className="max-w-4xl w-full glass-card p-8 md:p-12 shadow-2xl relative overflow-visible border border-purple-100">

         {/* 장식용 신비로운 배경 빛 */}
         <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 rounded-full blur-3xl -z-10"></div>
         <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl -z-10"></div>

         {/* 헤더 섹션 */}
         <div className="text-center mb-10">
           <div className="inline-flex items-center justify-center p-3 bg-purple-950/50 rounded-full border border-purple-500/30 mb-4 animate-pulse">
             <BookOpen className="w-8 h-8 text-[#FFD700]" />
           </div>
           <h1 className="text-3xl md:text-4xl font-serif mb-3 tracking-widest text-gold-cosmic">
             {t('guideHeader')}
           </h1>
           <p className="text-purple-950 text-sm md:text-base max-w-xl mx-auto font-light leading-relaxed">
             {t('guideSub')}
           </p>
         </div>

         {/* 아르카나 구분 소개 */}
         <div className="grid md:grid-cols-2 gap-8 mb-10">
           {/* 메이저 아르카나 */}
           <div className="p-6 rounded-2xl bg-white/50 border border-purple-200 hover:border-purple-300/60 transition-all shadow-sm">
             <div className="flex items-center space-x-3 mb-4">
               <span className="p-2 bg-purple-100 rounded-lg text-amber-600">
                 <Layers className="w-5 h-5" />
               </span>
               <h2 className="text-xl font-bold text-purple-950 font-serif">{t('majorArcanaTitle')}</h2>
             </div>
             <p className="text-purple-800 text-sm leading-relaxed mb-4">
               {t('majorArcanaDesc')}
             </p>
             <div className="text-xs text-amber-700 font-semibold font-mono">
               {t('majorCountInfo')}
             </div>
           </div>

           {/* 마이너 아르카나 */}
           <div className="p-6 rounded-2xl bg-white/50 border border-purple-200 hover:border-purple-300/60 transition-all shadow-sm">
             <div className="flex items-center space-x-3 mb-4">
               <span className="p-2 bg-purple-100 rounded-lg text-amber-600">
                 <Compass className="w-5 h-5" />
               </span>
               <h2 className="text-xl font-bold text-purple-950 font-serif">{t('minorArcanaTitle')}</h2>
             </div>
             <p className="text-purple-800 text-sm leading-relaxed mb-4">
               {t('minorArcanaDesc')}
             </p>
             <div className="text-xs text-amber-700 font-semibold font-mono">
               {t('minorCountInfo')}
             </div>
           </div>
         </div>

         {/* 4대 원소 디테일 */}
         <div className="border-t border-purple-500/10 pt-8 mb-10">
           <h3 className="text-lg font-bold text-purple-950 mb-6 text-center font-serif tracking-wider">
             {t('suitsTitle')}
           </h3>
           <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
             
             {/* Wands */}
             <div className="p-4 rounded-xl bg-white/40 border border-purple-100 text-center shadow-sm">
               <Flame className="w-6 h-6 mx-auto mb-2 text-amber-500 animate-pulse" />
               <div className="font-bold text-sm text-purple-950 mb-1">{t('wandsTitle')}</div>
               <div className="text-amber-700 text-xs font-semibold mb-2">{t('wandsElement')}</div>
               <p className="text-purple-800 text-[11px] leading-relaxed">
                 {t('wandsDesc')}
               </p>
             </div>

             {/* Cups */}
             <div className="p-4 rounded-xl bg-white/40 border border-purple-100 text-center shadow-sm">
               <Droplets className="w-6 h-6 mx-auto mb-2 text-blue-500 animate-pulse" />
               <div className="font-bold text-sm text-purple-950 mb-1">{t('cupsTitle')}</div>
               <div className="text-blue-700 text-xs font-semibold mb-2">{t('cupsElement')}</div>
               <p className="text-purple-800 text-[11px] leading-relaxed">
                 {t('cupsDesc')}
               </p>
             </div>

             {/* Swords */}
             <div className="p-4 rounded-xl bg-white/40 border border-purple-100 text-center shadow-sm">
               <Wind className="w-6 h-6 mx-auto mb-2 text-teal-600 animate-pulse" />
               <div className="font-bold text-sm text-purple-950 mb-1">{t('swordsTitle')}</div>
               <div className="text-teal-700 text-xs font-semibold mb-2">{t('swordsElement')}</div>
               <p className="text-purple-800 text-[11px] leading-relaxed">
                 {t('swordsDesc')}
               </p>
             </div>

             {/* Pentacles */}
             <div className="p-4 rounded-xl bg-white/40 border border-purple-100 text-center shadow-sm">
               <Shield className="w-6 h-6 mx-auto mb-2 text-emerald-600 animate-pulse" />
               <div className="font-bold text-sm text-purple-950 mb-1">{t('pentaclesTitle')}</div>
               <div className="text-emerald-700 text-xs font-semibold mb-2">{t('pentaclesElement')}</div>
               <p className="text-purple-800 text-[11px] leading-relaxed">
                 {t('pentaclesDesc')}
               </p>
             </div>

           </div>
         </div>

         {/* 액션 버튼 */}
         <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4">
           <button
             onClick={() => navigate('/cards/gallery')}
             className="w-full sm:w-auto py-3 px-8 bg-gradient-to-r from-[#FF6B6B] to-[#FF8E53] hover:from-[#FF5252] hover:to-[#FF7A3B] text-white font-bold rounded-xl shadow-lg hover:shadow-orange-500/20 border-0 transition-all font-serif flex items-center justify-center space-x-2"
           >
             <Sparkles className="w-4 h-4 text-white" />
             <span>{t('viewAllCardsBtn')}</span>
           </button>
           
           <button
             onClick={() => navigate('/')}
             className="w-full sm:w-auto py-3 px-8 border border-[#FF6B6B]/45 hover:bg-[#FF6B6B]/10 text-[#FF6B6B] font-semibold rounded-xl transition-all flex items-center justify-center bg-transparent"
           >
             {t('goHomeBtn')}
           </button>
         </div>

       </div>
     </div>
   );
}

export default CardsInfo;
