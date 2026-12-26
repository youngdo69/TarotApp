"""Run against the offline preview with Python Playwright and Chromium."""
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--autoplay-policy=user-gesture-required'])
    for mode in ('normal', 'reduce', 'abort', 'blocked', 'desktop'):
        mobile = mode != 'desktop'
        page = browser.new_page(viewport=dict(width=390 if mobile else 1366, height=844),
                                has_touch=mobile, is_mobile=mobile,
                                reduced_motion='reduce' if mode == 'reduce' else 'no-preference')
        page.set_default_timeout(6500)
        if mode in ('blocked', 'abort'):
            page.add_init_script("""
              const play = HTMLVideoElement.prototype.play;
              HTMLVideoElement.prototype.play = function () {
                if (this.closest('.card-spread') && !window.retry &&
                    (%s || !this.muted)) return Promise.reject(new DOMException('test','AbortError'));
                return play.call(this);
              };
            """ % ('true' if mode == 'blocked' else 'false'))
        page.goto('http://localhost:3000/')
        page.get_by_text('체험 모드', exact=False).first.wait_for()
        page.locator('.angel-start').click()
        page.locator('textarea').first.fill('새로운 취미를 시작할까요?')
        page.get_by_role('button', name='입력', exact=True).click()
        video = page.locator('.card-spread video')
        cards = page.locator('.tarot-grid button')
        if mode in ('reduce', 'blocked'):
            video.wait_for(state='detached')
            cards.first.click()
            page.evaluate('window.retry=true')
            page.get_by_role('button', name='펼치기 영상').click()
        video.wait_for(state='visible')
        page.wait_for_timeout(800)
        assert video.evaluate("v=>v.currentTime > 0.1")
        src, muted, audio = video.evaluate('v=>[v.currentSrc,v.muted,v.webkitAudioDecodedByteCount]')
        assert src.endswith('angel-flick-mobile.mp4' if mobile else 'angel-flick.mp4'), src
        assert muted == (mode == 'abort')
        assert muted or audio > 0
        video.wait_for(state='detached')
        assert cards.count() == 78
        if mode in ('reduce', 'blocked'):
            assert cards.first.get_attribute('aria-pressed') == 'true'
        print(mode, 'passed', flush=True)
        page.close()
    browser.close()
