/* eslint-disable import/first */
// React 19와 react-scripts(CRA) 간의 개발 모드 에러 오버레이 호환성 버그를 해결하기 위한 패치입니다.
// 에러 오버레이 iframe이 DOM에 삽입되는 즉시 제거하여 화면 차단 현상을 방지합니다.
if (process.env.NODE_ENV === 'development') {
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.tagName === 'IFRAME') {
          node.remove();
          console.warn('[Overlay Cleared] react-error-overlay iframe was auto-removed to prevent screen blocking.');
        }
      });
    });
  });

  if (document.body) {
    observer.observe(document.body, { childList: true });
  } else {
    document.addEventListener('DOMContentLoaded', () => {
      observer.observe(document.body, { childList: true });
    });
  }
}

// 모바일 브라우저/스마트폰 캐시 자동 우회 및 버저닝
const CURRENT_APP_VERSION = "2026.07.25.v18";
try {
  const savedVersion = localStorage.getItem("goodtarot_app_version");
  if (savedVersion !== CURRENT_APP_VERSION) {
    localStorage.setItem("goodtarot_app_version", CURRENT_APP_VERSION);
    if (savedVersion) {
      window.location.reload(true);
    }
  }
} catch (e) {
  console.error("Auto version check error:", e);
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (let registration of registrations) {
      registration.unregister();
    }
  });
}

import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { LanguageProvider } from './context/LanguageContext';

const root = ReactDOM.createRoot(document.getElementById('root'));
// React StrictMode의 이중 마운트 동작으로 인한 비동기 중복 요청 현상을 방지하기 위해
// StrictMode 랩퍼 없이 렌더링합니다.
root.render(
  <LanguageProvider>
    <App />
  </LanguageProvider>
);
