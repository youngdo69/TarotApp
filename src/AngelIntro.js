import { useLanguage } from './context/LanguageContext';
import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Sparkles } from 'lucide-react';
import './AngelIntro.css';

export default function AngelIntro({ onStart }) {
  const { language, setLanguage, t } = useLanguage();
  const en = language === 'en';
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  function startReading() {
    // Keep the looping intro silent until the user enters the reading.
    new Audio('/videos/angel-start.mp3').play().catch(() => {});
    onStart();
  }

  function play() {
    video.current.play().catch(() => setPlaying(false));
  }

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) play();
  }, []);

  return (
    <section className="angel-intro" aria-label={en ? 'Tarot Angel' : '타로천사'}>
      <div className="angel-card">
        <img src="/videos/celestial.webp" alt={en ? 'Angel holding a glowing orb' : '빛나는 구슬을 든 타로천사'} />
        <video
          ref={video}
          src="/videos/celestial.mp4"
          poster="/videos/celestial.webp"
          muted loop playsInline preload="none" aria-hidden="true"
          hidden={failed}
          onPlaying={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => setFailed(true)}
        />
        {!failed && (
          <button className="angel-toggle"
            aria-label={playing ? (en ? 'Pause' : '영상 일시정지') : (en ? 'Play' : '영상 재생')}
            onClick={() => playing ? video.current.pause() : play()}>
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
        )}
      </div>
      <button className="angel-start" onClick={startReading}>
        <Sparkles size={19} aria-hidden="true" /> {t('startReadingBtn')}
      </button>
      <button className="angel-language" onClick={() => setLanguage(en ? 'ko' : 'en')}>
        {en ? '한국어 (Korean)' : 'English (영어 버전)'}
      </button>
    </section>
  );
}
