// Build a disposable copy. Never change src/firebase.js or the production output.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const app = path.resolve(__dirname, '..');
fs.mkdirSync(path.join(app, ".preview"), {recursive: true});
const work = fs.mkdtempSync(path.join(app, '.preview', 'app-'));
for (const item of ['src', 'public', 'package.json', 'tailwind.config.js', 'postcss.config.js']) {
  fs.cpSync(path.join(app, item), path.join(work, item), { recursive: true });
}
fs.symlinkSync(path.join(app, 'node_modules'), path.join(work, 'node_modules'), 'junction');
fs.copyFileSync(path.join(__dirname, 'firebase.js'), path.join(work, 'src/firebase.js'));
for (const name of ['Auth', 'Admin', 'Dashboard', 'Payment']) {
  fs.writeFileSync(path.join(work, 'src/pages', name+'.js'), `
    import React from 'react';
    export default function Offline() {
      return <section className="text-center py-5 text-dark">
        <p>테스트 화면에서는 계정 관리와 실제 결제를 사용할 수 없습니다.</p>
        <a href="/">타로 상담 체험으로 돌아가기</a>
      </section>;
    }`);
}
const css = path.join(work, 'src/index.css');
fs.writeFileSync(css, fs.readFileSync(css, 'utf8').replace(/^@import url.*fonts.googleapis.com.*$/m, ''));
const html = path.join(work,'public/index.html');
const original = fs.readFileSync(html,'utf8');
fs.writeFileSync(html, original.replace('<script src="https://cdn.portone.io/v2/browser-sdk.js"></script>', '')
  .replace('<head>', `<head>
  <meta name="robots" content="noindex">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; form-action 'none'">`)
  .replace('<body>', `<body><div style="position:fixed;top:0;left:0;right:0;background:#321954;color:white;font:12px/26px sans-serif;text-align:center;z-index:1000">체험 모드 · 모의 응답 · 결제 및 쿠폰 차감 없음</div>
  <style>.App > .fixed.top-0 {top:26px!important} body:has(.card-spread:not([hidden])) > div:first-child{display:none} @media (orientation:landscape) and (max-height:600px){.App:has(.tarot-picker){padding-top:101px!important}}</style>`));
execFileSync(process.execPath,[require.resolve('react-scripts/scripts/build')],{
  cwd: work, stdio: 'inherit', env: {...process.env, GENERATE_SOURCEMAP:'false', BUILD_PATH:'build'}
});
fs.cpSync(path.join(work,'build'), path.join(app,'.preview','site'), {recursive:true});
