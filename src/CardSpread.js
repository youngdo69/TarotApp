import React, { useEffect } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import './CardSpread.css';

// Start on the submit gesture, before the async card count request. Keep the
// same media element so browsers can resume it with audio after the response.
export function prepareSpread(video) {
  if (!video || window.matchMedia('(prefers-reduced-motion: reduce)').matches || video.error) {
    return;
  }
  video.play().then(() => {
    if (video.hidden) video.pause();
  }).catch(() => {
    // Retry when visible. Some browsers disallow playing hidden media.
  });
}

export default function CardSpread({ videoRef, active, onFinish, language }) {
  const present = useIsPresent();
  useEffect(() => {
    if (!active || !present) return;
    const video = videoRef.current;
    if (video.error) video.load();

    // Mounting the deck can take a few frames on mobile. Show the full clip.
    if (video.currentTime > 0) video.currentTime = 0;

    // Allow for a slow connection, then give the clip its full duration.
    let cancelled = false;
    let timeout = setTimeout(onFinish, 8000);
    async function play() {
      try {
        await video.play();
      } catch {
        if (cancelled) return;
        // Mobile browsers can also reject with AbortError after a hidden play.
        video.muted = true;
        try {
          await video.play();
        } catch {
          if (!cancelled) onFinish();
          return;
        }
      }
      if (cancelled) return;
      clearTimeout(timeout);
      timeout = setTimeout(onFinish, 6000);
    }
    play();
    return () => {
      cancelled = true;
      clearTimeout(timeout);
      video.pause();
    };
  }, [active, onFinish, present, videoRef]);

  return (
    <motion.section
      className="card-spread"
      aria-label={language === 'en' ? 'Card spread' : '타로 카드 펼치기'}
      hidden={!active}
      initial={false}
      inert={!present}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
    >
      <link rel="preload" as="image" href="/images/tarot-back.png" />
      <video
        ref={videoRef}
        hidden={!active}
        poster="/videos/angel-flick.webp"
        preload="auto"
        playsInline
        onEnded={active ? onFinish : undefined}
        onError={active ? onFinish : undefined}
        aria-label={language === 'en' ? 'An angel fans out the deck' : '천사의 손이 타로 카드를 부채꼴로 펼칩니다'}
      >
        <source media="(max-width: 1024px), (pointer: coarse)" src="/videos/angel-flick-mobile.mp4" type="video/mp4" />
        <source src="/videos/angel-flick.mp4" type="video/mp4" />
      </video>
      <button type="button" onClick={onFinish}>{language === 'en' ? 'Skip' : '건너뛰기'}</button>
    </motion.section>
  );
}
