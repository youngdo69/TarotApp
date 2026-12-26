const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

async function build() {
  const response = await fetch('https://goodtarot.web.app/__/firebase/init.json');
  if (!response.ok) throw Error('Cannot load Firebase public config');
  const config = await response.json();
  if (config.projectId !== 'youngdo69-tarotapp') throw Error('Unexpected Firebase project');
  const env = {...process.env, BUILD_PATH: 'hosting-build', GENERATE_SOURCEMAP: 'false', PUBLIC_URL: '/'};
  for (const key of ['apiKey','appId','authDomain','projectId','storageBucket','messagingSenderId']) {
    if (!config[key]) throw Error('Missing Firebase setting ' + key);
    env['REACT_APP_FIREBASE_' + key.replace(/[A-Z]/g, '_$&').toUpperCase()] = config[key];
  }
  execFileSync(process.execPath, [require.resolve('react-scripts/scripts/build')], {env, stdio:'inherit'});
  const folder = path.resolve(env.BUILD_PATH);
  const js = JSON.parse(fs.readFileSync(path.join(folder,'asset-manifest.json'))).files['main.js'];
  const code = fs.readFileSync(path.join(folder,js),'utf8');
  for (const value of [config.appId, config.apiKey, 'getTarotReading', 'determineCardCount']) {
    if (!code.includes(value)) throw Error('Missing Firebase integration');
  }
  for (const file of ['celestial.mp4','celestial.webp','angel-start.mp3','angel-flick.mp4','angel-flick-mobile.mp4','angel-flick.webp']) {
    if (!fs.statSync(path.join(folder,'videos',file)).size) throw Error(file);
  }
}
build().catch(error => {console.error(error.message); process.exitCode = 1;});
