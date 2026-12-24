"""Run with Python Playwright and Chromium against npm run preview only."""
import shutil
from playwright.sync_api import sync_playwright


def pinch(page, session, start, end):
    for step in range(11):
        radius = start + (end - start) * step / 10
        session.send("Input.dispatchTouchEvent", {
            "type": "touchStart" if not step else "touchMove",
            "touchPoints": [{"x": 195 + direction * radius, "y": 380, "id": index}
                            for index, direction in enumerate((-1, 1))],
        })
        page.wait_for_timeout(25)
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    page.wait_for_timeout(300)


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(viewport={"width": 390, "height": 844},
                            is_mobile=True, has_touch=True, reduced_motion="reduce")
    page.goto("http://localhost:3000/")
    page.get_by_text("체험 모드", exact=False).first.wait_for(timeout=5000)
    page.locator(".angel-start").click()
    page.locator("textarea").first.fill("주말 나들이는 어디가 좋을까요?")
    page.get_by_role("button", name="입력", exact=True).click()
    cards = page.locator(".tarot-grid button")
    cards.first.wait_for(timeout=6000)
    assert cards.count() == 78
    cards.first.tap()
    for width, height in [(390, 844), (844, 390), (320, 568), (568, 320),
                          (667, 375), (932, 430), (768, 1024), (1366, 768), (390, 844)]:
        page.set_viewport_size({"width": width, "height": height})
        page.wait_for_timeout(400)
        rows = cards.evaluate_all("""buttons => {
          const rects = buttons.map(b => b.getBoundingClientRect());
          if (document.documentElement.scrollWidth > innerWidth ||
              rects.some(r => r.left < 0 || r.right > innerWidth || !r.width)) return -1;
          return new Set(rects.map(r => r.top)).size;
        }""")
        print(width, height, rows, flush=True)
        assert rows == (6 if width < height else 3)
        assert cards.first.get_attribute("aria-pressed") == "true"
    session = page.context.new_cdp_session(page)
    pinch(page, session, 140, 50)
    assert page.locator(".tarot-grid.is-compact").count() == 1
    pinch(page, session, 50, 140)
    assert page.evaluate("visualViewport.scale") > 1
    pinch(page, session, 140, 30)
    assert page.evaluate("visualViewport.scale") == 1
    assert page.locator(".tarot-grid button[aria-pressed=true]").count() == 1
    cards.last.tap()
    assert cards.last.get_attribute("aria-pressed") == "true"
    page.locator(".tarot-picker-heading button").tap()
    cards.nth(38).tap()
    page.locator(".tarot-picked").wait_for(timeout=3000)
    assert page.locator(".tarot-picked img").count() == 3
    browser.close()
