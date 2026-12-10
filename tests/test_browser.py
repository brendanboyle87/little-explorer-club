"""Device flows use fixture or saved WAVs, never TTS or downloaded model weights."""
import io
import json
from pathlib import Path
import socket
import subprocess
import sys
import time
import urllib.request
import wave

import pytest
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
pytestmark = pytest.mark.browser


@pytest.fixture(scope="module")
def base_url():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0)); port = sock.getsockname()[1]
    process = subprocess.Popen([sys.executable, "server.py", "--port", str(port)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    url = f"http://127.0.0.1:{port}"
    try:
        for _ in range(100):
            try:
                urllib.request.urlopen(url + "/health", timeout=.5)
                break
            except OSError:
                time.sleep(.05)
        else:
            raise RuntimeError("Test server did not start")
        yield url
    finally:
        process.terminate(); process.wait(timeout=10)


@pytest.fixture(scope="module")
def browsers():
    with sync_playwright() as playwright:
        result = {"chromium": playwright.chromium.launch(), "webkit": playwright.webkit.launch()}
        yield result
        for browser in result.values():
            browser.close()


def fixture_audio(seconds=10):
    stream = io.BytesIO()
    with wave.open(stream, "wb") as wav:
        wav.setnchannels(1); wav.setsampwidth(2); wav.setframerate(24000); wav.writeframes(b"\0\0" * int(24000 * seconds))
    return stream.getvalue()


def state(page):
    return json.loads(page.evaluate("window.render_game_to_text()"))


def open_category_activity(page, category, lesson):
    page.locator(f'#adventures [data-scene="{category}"]').tap()
    page.locator(f'#adventures [data-scene="{lesson}"]').tap()


def enter_scene(page, scene):
    world = "stars" if scene in ["starbirth", "starcolors", "nursery"] else "galaxies" if scene in ["galaxybirth", "collision"] else "blackholes"
    if state(page)["scene"] == "home":
        page.locator('#adventures [data-scene="space"]').click()
    if state(page)["scene"] == "space":
        page.locator(f'[data-scene="{world}"]').click()
    page.locator(f'#adventures [data-scene="{scene}"]').click()


def wait_until(page, expression, timeout=5):
    # wait_for_function evaluates a string inside the page and conflicts with our strict CSP.
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if page.evaluate(expression):
            return
        page.wait_for_timeout(50)
    raise AssertionError(f"Timed out waiting for: {expression}")


def check_onscreen(page, selector):
    viewport = page.viewport_size
    for button in page.locator(selector).all():
        if not button.is_visible():
            continue
        box = button.bounding_box()
        assert box["x"] >= 0 and box["y"] >= 0
        assert box["x"] + box["width"] <= viewport["width"] + 1
        assert box["y"] + box["height"] <= viewport["height"] + 1
        assert button.evaluate("el => { const r=el.getBoundingClientRect(); return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)); }")


DEVICES = [(1024, 600), (600, 1024), (390, 844), (844, 390), (1280, 800)]


@pytest.mark.parametrize("engine", ["chromium", "webkit"])
@pytest.mark.parametrize("dimensions", DEVICES)
def test_child_flow(browsers, base_url, engine, dimensions):
    context = browsers[engine].new_context(viewport={"width":dimensions[0],"height":dimensions[1]}, has_touch=True)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/audio/*.wav*", lambda route: route.fulfill(status=200, content_type="audio/wav", body=fixture_audio()))
    try:
        page.goto(base_url)
        page.wait_for_selector('body[data-ready="true"]')
        assert state(page)["audio"] == "idle"  # no initial autoplay
        assert page.locator('body').get_attribute('data-theme') == 'club'
        assert page.locator('.space-dust').evaluate('el => getComputedStyle(el).display') == 'none'
        assert page.locator('body').evaluate('el => getComputedStyle(el).colorScheme') == 'light'
        assert page.evaluate("document.documentElement.scrollHeight <= innerHeight")
        check_onscreen(page, '#featured [data-scene], #welcome-replay')
        for scene in ["formation", "distance", "inside"]:
            enter_scene(page, scene)
            assert state(page)["scene"] == scene
            assert page.locator('body').get_attribute('data-theme') == 'space'
            assert page.locator('.space-dust').is_visible()
            check_onscreen(page, '#home-button, #replay-button, #next-button')
            page.locator('#next-button').tap()
            assert state(page)["step"] == 1
            page.locator('#previous-button').tap()
            assert state(page)["step"] == 0
            page.locator('#replay-button').tap()
            expect(page.locator('#replay-button')).to_have_attribute('data-audio-state','playing')
            total = 4 if scene == "distance" else 5
            for _ in range(total - 1):
                page.locator('#next-button').tap()
            assert state(page)["step"] == total - 1
            page.locator('#next-button').tap()
            assert state(page)["step"] == 0
            page.locator('#home-button').tap()
            assert state(page)["scene"] == "home" and state(page)["audio"] == "idle"
            assert page.locator('body').get_attribute('data-theme') == 'club'
        enter_scene(page, 'flight')
        before = state(page)
        box = page.locator('#playfield').bounding_box()
        page.mouse.move(box['x']+before['toy']['x'], box['y']+before['toy']['y'])
        page.mouse.down()
        near_x = before['horizon']['x'] - before['horizon']['r'] * 1.4
        page.mouse.move(box['x']+near_x, box['y']+before['horizon']['y'], steps=8)
        assert state(page)['near'] and not state(page)['captured']
        page.mouse.move(box['x']+before['horizon']['x'],box['y']+before['horizon']['y'], steps=8)
        assert state(page)['captured']
        page.mouse.move(box['x']+before['toy']['x'],box['y']+before['toy']['y'], steps=4)
        page.mouse.up()
        assert state(page)['captured']
        assert state(page)['narration'] == 'flight-crossed'
        page.locator('#reset-button').tap()
        assert not state(page)['captured'] and not state(page)['near']
        check_onscreen(page, '#space-toy, #reset-button, #replay-button')
        # Keyboard alternatives work, including after capture/reset.
        page.locator('#space-toy').focus()
        start = state(page)['toy']['x']
        page.keyboard.press('ArrowRight')
        assert state(page)['toy']['x'] > start
        page.keyboard.press('Home')
        assert state(page)['toy']['x'] == pytest.approx(start)
        assert not errors
        screenshot_dir = ROOT / "work/playwright/devices"
        screenshot_dir.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(screenshot_dir / f"{engine}-{dimensions[0]}x{dimensions[1]}-flight.png"))
    finally:
        context.close()


@pytest.mark.parametrize("engine", ["chromium", "webkit"])
def test_missing_audio_does_not_freeze_navigation(browsers, base_url, engine):
    context = browsers[engine].new_context(viewport={"width":600,"height":1024})
    page = context.new_page()
    page.route('**/audio/*.wav*', lambda route: route.fulfill(status=404))
    page.goto(base_url)
    page.wait_for_selector('body[data-ready="true"]')
    enter_scene(page, 'flight')
    expect(page.locator('#replay-button')).to_have_attribute('data-audio-state','missing')
    page.locator('#reset-button').click()
    assert not state(page)['captured']
    page.locator('#home-button').click()
    assert state(page)['scene'] == 'home'
    enter_scene(page, 'distance')
    page.locator('#next-button').click()
    assert state(page)['step'] == 1
    context.close()


def test_reduced_motion(browsers, base_url):
    context = browsers['chromium'].new_context(viewport={"width":390,"height":844}, reduced_motion='reduce')
    page = context.new_page(); page.goto(base_url)
    page.wait_for_selector('body[data-ready="true"]')
    assert page.locator('.space-dust').evaluate("el => getComputedStyle(el).animationName") == 'none'
    enter_scene(page, 'formation')
    page.locator('#next-button').click()
    assert state(page)['step'] == 1
    context.close()


@pytest.mark.parametrize("engine", ["chromium", "webkit"])
def test_replay_interruption_and_paused_mystery_answer(browsers, base_url, engine):
    context = browsers[engine].new_context(viewport={"width":600,"height":1024})
    page = context.new_page()
    page.add_init_script("""
      const OriginalAudio = window.Audio;
      window.__testAudioElements = [];
      window.Audio = function(...args) {
        const audio = new OriginalAudio(...args);
        window.__testAudioElements.push(audio);
        return audio;
      };
      window.Audio.prototype = OriginalAudio.prototype;
    """)
    page.route('**/audio/*.wav*', lambda route: route.fulfill(status=200, content_type='audio/wav',
        body=fixture_audio(.3 if 'inside-question' in route.request.url else 10)))
    try:
        page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
        assert page.evaluate("__testAudioElements.filter(a => !a.paused).length") == 0
        page.locator('#welcome-replay').click()
        wait_until(page, "__testAudioElements.some(a => !a.paused && a.currentTime > .4)")
        page.locator('#welcome-replay').click()
        wait_until(page, "__testAudioElements.filter(a => !a.paused).length === 1")
        assert page.evaluate("__testAudioElements.find(a => !a.paused).currentTime") < .4
        enter_scene(page, 'inside')
        assert page.evaluate("__testAudioElements.filter(a => !a.paused).length") <= 1
        for _ in range(3):
            page.locator('#next-button').click()
        assert state(page)['step'] == 3
        started = time.monotonic()
        wait_until(page, "JSON.parse(render_game_to_text()).step === 4")
        assert time.monotonic() - started >= 1.2
        assert state(page)['narration'] == 'inside-answer'
        page.locator('#home-button').click()
        assert page.evaluate("__testAudioElements.every(a => a.paused)")
    finally:
        context.close()


def test_fast_swipe_cannot_jump_over_horizon(browsers, base_url):
    context = browsers['chromium'].new_context(viewport={"width":1024,"height":600})
    page = context.new_page(); page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
    enter_scene(page, 'flight')
    s = state(page); box = page.locator('#playfield').bounding_box()
    page.mouse.move(box['x']+s['toy']['x'],box['y']+s['toy']['y']); page.mouse.down()
    page.mouse.move(box['x']+s['horizon']['x']-s['horizon']['r']*2,box['y']+s['horizon']['y'])
    page.mouse.move(box['x']+s['horizon']['x']+s['horizon']['r']*2,box['y']+s['horizon']['y'])
    page.mouse.up()
    assert state(page)['captured']
    context.close()


def test_home_and_all_scenes_make_only_local_requests(browsers, base_url):
    context = browsers['chromium'].new_context(viewport={"width":1024,"height":600})
    page = context.new_page(); requests = []
    page.on('request', lambda request: requests.append(request.url))
    page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
    for scene in ['formation','flight','distance','inside','starbirth','starcolors','nursery','galaxybirth','collision']:
        enter_scene(page, scene)
        page.locator('#home-button').click()
    assert all(url.startswith(base_url) for url in requests)
    assert page.evaluate("navigator.serviceWorker.getRegistrations().then(r => r.length)") == 0
    context.close()


@pytest.mark.parametrize("engine", ["chromium", "webkit"])
def test_browser_audio_restriction_can_be_replayed(browsers, base_url, engine):
    context = browsers[engine].new_context(viewport={"width":390,"height":844})
    page = context.new_page()
    page.add_init_script("""
      const originalPlay = HTMLMediaElement.prototype.play;
      window.__denyVoice = true;
      HTMLMediaElement.prototype.play = function() {
        if (window.__denyVoice) return Promise.reject(new DOMException('A gesture is required', 'NotAllowedError'));
        return originalPlay.call(this);
      };
    """)
    page.route('**/audio/*.wav*', lambda route: route.fulfill(status=200, content_type='audio/wav', body=fixture_audio()))
    try:
        page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
        enter_scene(page, 'formation')
        expect(page.locator('#replay-button')).to_have_attribute('data-audio-state','blocked')
        page.locator('#next-button').click()
        assert state(page)['step'] == 1
        page.evaluate('window.__denyVoice = false')
        page.locator('#replay-button').click()
        expect(page.locator('#replay-button')).to_have_attribute('data-audio-state','playing')
        page.locator('#home-button').click()
        assert state(page)['scene'] == 'home'
    finally:
        context.close()


FIXTURE_MODULE = """
export function mount({root, initialState, speak, listen, onCleanup}) {
  let value = initialState?.value || 0;
  let ticks = 0;
  const button = document.createElement('button');
  button.id = 'fixture-action';
  root.append(button);
  const draw = () => {button.textContent = `Discover ${value}`;};
  listen(button, 'click', () => {value++; draw(); speak('fixture-hello');});
  listen(window, 'fixture-pulse', () => {window.__fixturePulses = (window.__fixturePulses || 0) + 1;});
  onCleanup(() => {window.__fixtureCleanups = (window.__fixtureCleanups || 0) + 1;});
  draw();
  return {reset() {value=0; draw();}, getState() {return {value,ticks};}, tick(dt) {ticks+=dt;}};
}
"""


def fixture_module(page, *, archived=False, pending_imports=None, many=False):
    catalog = json.loads((ROOT / 'app/catalog.json').read_text())
    catalog['categories'].append({'id':'test-lab','title':'Test lab','subtitle':'A disposable fixture','art':'rocket','color':'mint','welcome':'welcome'})
    catalog['experiences'].append({'id':'fixture-question','question':'Can a module work independently?', 'title':'Try a new discovery',
        'category':'test-lab','art':'rocket','color':'mint','published':'2099-01-01','archived':archived,'kind':'module',
        'entry':'experiences/fixture-question/index.js','content':'experiences/fixture-question/content.json'})
    if many:
        # A large collection must scroll without shrinking its cards or losing navigation.
        for index in range(14):
            entry = dict(catalog['experiences'][-1], id=f'fixture-{index}', collection=None, kind='legacy')
            catalog['experiences'].append(entry)
    page.route('**/catalog.json', lambda route: route.fulfill(json=catalog))
    lesson = {'clips':['fixture-hello'], 'narration':[{'id':'fixture-hello','scene':'fixture-question','text':'A test discovery.', 'display':'A test discovery.', 'audio':'audio/fixture-hello.wav'}]}
    page.route('**/experiences/fixture-question/content.json', lambda route: route.fulfill(json=lesson))
    if pending_imports is not None:
        page.route('**/experiences/fixture-question/index.js', lambda route: pending_imports.append(route))
    else:
        page.route('**/experiences/fixture-question/index.js', lambda route: route.fulfill(content_type='text/javascript', body=FIXTURE_MODULE))
    page.route('**/audio/*.wav*', lambda route: route.fulfill(status=200, content_type='audio/wav', body=fixture_audio()))


@pytest.mark.parametrize('engine,dimensions', [('chromium',(1024,600)), ('webkit',(390,844))])
def test_registered_module_lifecycle_and_library(browsers, base_url, engine, dimensions):
    context = browsers[engine].new_context(viewport={'width':dimensions[0], 'height':dimensions[1]}, has_touch=True)
    page = context.new_page(); errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    fixture_module(page)
    try:
        page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
        assert state(page)['library']['newest'] == 'fixture-question'
        check_onscreen(page, '#featured [data-scene], #welcome-replay')
        page.locator('#featured [data-scene="fixture-question"]').click()
        page.wait_for_selector('#fixture-action')
        assert page.locator('body').get_attribute('data-theme') == 'club'
        page.locator('#fixture-action').click()
        assert state(page)['activity']['value'] == 1
        assert state(page)['narration'] == 'fixture-hello'
        expect(page.locator('#replay-button')).to_have_attribute('data-audio-state','playing')
        page.locator('#reset-button').click()
        assert state(page)['activity']['value'] == 0
        page.locator('#fixture-action').click()
        page.evaluate("dispatchEvent(new Event('fixture-pulse'))")
        assert page.evaluate('window.__fixturePulses') == 1
        screenshots = ROOT / 'work/playwright/library'
        screenshots.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(screenshots / f'{engine}-module.png'))
        page.locator('#activity-back').click()
        assert state(page)['scene'] == 'test-lab'
        assert page.locator('#module-stage').inner_text() == ''
        assert page.evaluate('window.__fixtureCleanups') == 1
        page.evaluate("dispatchEvent(new Event('fixture-pulse'))")
        assert page.evaluate('window.__fixturePulses') == 1
        page.locator('#adventures [data-scene="fixture-question"]').click()
        page.wait_for_selector('#fixture-action')
        assert state(page)['activity']['value'] == 1  # optional saved-state contract
        page.locator('#home-button').click()
        assert state(page)['audio'] == 'idle'
        assert page.evaluate('window.__fixtureCleanups') == 2
        page.locator('#adventures [data-scene="test-lab"]').click()
        page.locator('#menu-home').click()
        assert state(page)['scene'] == 'home'
        page.screenshot(path=str(screenshots / f'{engine}-home.png'))
        assert not errors
    finally:
        context.close()


def test_archive_hides_feature_category_and_legacy_links(browsers, base_url):
    context = browsers['chromium'].new_context(viewport={'width':1024, 'height':600})
    page = context.new_page(); fixture_module(page, archived=True)
    page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
    assert state(page)['library']['newest'] != 'fixture-question'
    assert 'test-lab' not in state(page)['library']['choices']
    assert page.locator('[data-scene="fixture-question"]').count() == 0
    context.close()


def test_leaving_during_module_import_cancels_mount(browsers, base_url):
    context = browsers['chromium'].new_context(viewport={'width':1024, 'height':600})
    page = context.new_page(); pending=[]
    fixture_module(page, pending_imports=pending)
    page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
    page.locator('#featured [data-scene="fixture-question"]').click()
    expect(page.locator('#module-stage')).to_have_attribute('aria-busy','true')
    page.locator('#home-button').click()
    assert pending
    pending[0].fulfill(content_type='text/javascript', body=FIXTURE_MODULE)
    page.wait_for_timeout(150)
    assert state(page)['scene'] == 'home'
    assert page.locator('#fixture-action').count() == 0
    page.evaluate("dispatchEvent(new Event('fixture-pulse'))")
    assert page.evaluate('window.__fixturePulses || 0') == 0
    context.close()


def test_growing_library_scrolls_and_keeps_controls(browsers, base_url):
    context = browsers['webkit'].new_context(viewport={'width':390, 'height':844}, has_touch=True)
    page = context.new_page(); fixture_module(page, many=True)
    page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
    space = page.locator('#adventures [data-scene="space"]')
    category = page.locator('#adventures [data-scene="test-lab"]')
    assert category.bounding_box()['y'] >= space.bounding_box()['y'] + space.bounding_box()['height']
    category.scroll_into_view_if_needed()
    assert page.locator('#library-scroll').evaluate('el => el.scrollTop > 0 && el.scrollWidth <= el.clientWidth + 1')
    page.locator('#adventures [data-scene="test-lab"]').click()
    assert page.locator('#adventures button').count() == 15
    page.mouse.move(200, 450)
    page.mouse.wheel(0, 500)
    wait_until(page, "document.getElementById('library-scroll').scrollTop > 100")
    assert page.locator('#library-scroll').evaluate('el => el.scrollWidth <= el.clientWidth + 1')
    last = page.locator('#adventures button').last
    last.scroll_into_view_if_needed()
    assert last.bounding_box()['height'] >= 100
    check_onscreen(page, '#adventures button:last-child, #welcome-replay, #menu-home')
    screenshots = ROOT / 'work/playwright/library'
    screenshots.mkdir(parents=True, exist_ok=True)
    page.screenshot(path=str(screenshots / 'webkit-growing-library.png'))
    context.close()


@pytest.mark.parametrize('engine', ['chromium','webkit'])
def test_legacy_space_activities_and_back_resume(browsers, base_url, engine):
    context = browsers[engine].new_context(viewport={'width':1024, 'height':600}, has_touch=True)
    page = context.new_page(); errors=[]
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.route('**/audio/*.wav*', lambda route: route.fulfill(status=200, content_type='audio/wav', body=fixture_audio()))
    page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
    try:
        for scene in ('starbirth', 'galaxybirth'):
            enter_scene(page, scene)
            for index in range(4): page.locator(f'#gas-{index}').press('Enter')
            assert state(page)['activity']['gas'] == 4
            page.locator('#time-play').click()
            page.evaluate('window.advanceTime(15000)')
            assert state(page)['activity']['progress'] == 1
            if scene == 'galaxybirth':
                page.locator('#small-galaxy').press('Enter')
                assert state(page)['activity']['joined']
            page.locator('#activity-back').click()
            page.locator(f'#adventures [data-scene="{scene}"]').click()
            assert state(page)['activity']['gas'] == 4
            assert not state(page)['activity']['playing']
            page.locator('#reset-button').click()
            assert state(page)['activity']['gas'] == 0
            page.locator('#home-button').click()
        enter_scene(page, 'starcolors')
        page.locator('#color-wheel').fill('100')
        page.locator('#color-wheel').dispatch_event('change')
        assert state(page)['activity']['temperature'] == 100
        page.locator('#color-challenge').click()
        hot = state(page)['activity']['pair']['hotSide']
        page.locator(f'#choose-{hot}').click()
        assert state(page)['activity']['correct']
        page.locator('#home-button').click()
        enter_scene(page, 'collision')
        page.locator('#choose-path-miss').click()
        page.locator('#time-wheel').fill('100')
        assert state(page)['activity']['path'] == 'miss'
        assert state(page)['activity']['progress'] == 1
        page.locator('#reset-button').click()
        assert state(page)['activity']['progress'] == 0
        page.locator('#home-button').click()
        enter_scene(page, 'nursery')
        page.locator('#nursery-enter').click()
        assert state(page)['activity']['zoomed']
        box = page.locator('#playfield').bounding_box()
        lens = page.locator('#telescope-lens').bounding_box()
        page.mouse.move(lens['x']+lens['width']/2, lens['y']+lens['height']/2)
        page.mouse.down()
        for x,y in ((.31,.32),(.60,.26),(.70,.65),(.40,.73)):
            page.mouse.move(box['x']+x*box['width'],box['y']+y*box['height'],steps=3)
        page.mouse.up()
        assert len(state(page)['activity']['found']) == 4
        page.locator('#nursery-make-star').click()
        assert state(page)['scene'] == 'starbirth'
        assert not errors
        screenshots = ROOT / 'work/playwright/library'
        screenshots.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(screenshots / f'{engine}-legacy-starbirth.png'))
    finally:
        context.close()



@pytest.mark.parametrize('engine,dimensions', [('chromium',(1024,600)), ('webkit',(390,844))])
def test_home_shows_latest_and_broad_categories(browsers, base_url, engine, dimensions):
    context = browsers[engine].new_context(viewport={'width':dimensions[0],'height':dimensions[1]})
    page = context.new_page()
    catalog = json.loads((ROOT / 'app/catalog.json').read_text())
    allowed = {'collision','starbirth'}
    for entry in catalog['experiences']: entry['archived'] = entry['id'] not in allowed
    page.route('**/catalog.json', lambda route: route.fulfill(json=catalog))
    page.route('**/audio/*.wav*', lambda route: route.fulfill(status=200, content_type='audio/wav', body=fixture_audio()))
    try:
        page.goto(base_url);page.wait_for_selector('body[data-ready="true"]')
        assert page.locator('#home-title').inner_text() == 'Latest discovery'
        assert page.locator('#featured [data-scene]').get_attribute('data-scene') == 'collision'
        assert page.locator('#adventures [data-scene]').evaluate_all('els => els.map(el => el.dataset.scene)') == ['space']
        assert page.locator('#home-screen [data-scene]').count() == 2
        page.locator('#adventures [data-scene="space"]').click()
        assert state(page)['library']['choices'] == ['stars','galaxies']
        page.locator('[data-scene="stars"]').click()
        page.locator('[data-scene="starbirth"]').click()
        assert state(page)['scene'] == 'starbirth'
        assert state(page)['activity']['gas'] == 0
        # Retiring the featured question promotes the next saved discovery.
        next(entry for entry in catalog['experiences'] if entry['id'] == 'collision')['archived'] = True
        page.reload(); page.wait_for_selector('body[data-ready="true"]')
        assert page.locator('#featured [data-scene]').get_attribute('data-scene') == 'starbirth'
        assert page.locator('#adventures [data-scene]').count() == 1
        page.locator('#featured [data-scene]').click()
        assert state(page)['scene'] == 'starbirth'
    finally:
        context.close()


@pytest.mark.parametrize('engine,dimensions', [
    ('chromium', (1024, 600)), ('webkit', (600, 1024)),
    ('webkit', (390, 844)), ('chromium', (844, 390)),
])
def test_bubble_level_workshop_real_audio(browsers, base_url, engine, dimensions):
    """Assembly gates tilt; the bubble follows the high end and returns to center."""
    context = browsers[engine].new_context(viewport={'width': dimensions[0], 'height': dimensions[1]}, has_touch=True)
    page = context.new_page()
    errors, failed_requests, remote_requests = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda response: failed_requests.append(response.url) if response.status >= 400 else None)
    page.on('request', lambda request: remote_requests.append(request.url) if not request.url.startswith(base_url) else None)
    shots = ROOT / 'work/playwright/bubble-level'
    shots.mkdir(parents=True, exist_ok=True)
    prefix = f'{engine}-{dimensions[0]}x{dimensions[1]}'
    try:
        page.goto(base_url)
        page.wait_for_selector('body[data-ready="true"]')
        page.locator('#adventures [data-scene="how-things-work"]').tap()
        page.locator('#adventures [data-scene="bubble-level"]').tap()
        expect(page.get_by_role('button', name='Add liquid', exact=True)).to_be_visible()
        assert state(page)['activity']['bubble'] is None
        expect(page.get_by_role('slider')).to_be_hidden()
        page.screenshot(path=str(shots / f'{prefix}-empty.png'))
        for label, stage_number, clip in [('Add liquid', 1, 'filled'), ('Seal the tube', 2, 'sealed'), ('Fit the frame', 3, 'ready')]:
            page.get_by_role('button', name=label, exact=True).tap()
            assert state(page)['activity']['stage'] == stage_number
            assert state(page)['narration'] == f'bubble-level-{clip}'
            wait_until(page, "JSON.parse(window.render_game_to_text()).audio === 'playing'")
            if stage_number == 1:
                page.evaluate('window.advanceTime(1400)')
                assert state(page)['activity']['filling'] == 1
                check_onscreen(page, '.bl-fill-tools button, .bl-build')
                original_radius = state(page)['activity']['bubble']['radius']
                page.get_by_role('button', name='Add more liquid', exact=True).tap()
                assert state(page)['activity']['bubble']['radius'] < original_radius
                assert state(page)['narration'] == 'bubble-level-more'
                page.get_by_role('button', name='Use less liquid', exact=True).tap()
                page.get_by_role('button', name='Use less liquid', exact=True).tap()
                assert state(page)['activity']['bubble']['radius'] > original_radius
                assert state(page)['narration'] == 'bubble-level-less'
                page.get_by_role('button', name='What is the liquid?', exact=True).tap()
                assert state(page)['narration'] == 'bubble-level-liquid'
                page.screenshot(path=str(shots / f'{prefix}-filled.png'))
        slider = page.get_by_role('slider', name='Tilt the level')
        check_onscreen(page, '.bl-build, .bl-tilt input, .bl-motion, #reset-button, #replay-button, #activity-back')
        assert state(page)['activity']['dose'] == 0  # factory amount before sealing
        stage_box = page.locator('#module-stage').bounding_box()
        result_box = page.locator('.bl-result').bounding_box()
        footer_box = page.locator('.scene-footer').bounding_box()
        assert result_box['y'] + result_box['height'] <= stage_box['y'] + stage_box['height'] + 1
        assert stage_box['y'] + stage_box['height'] <= footer_box['y'] + 1
        assert state(page)['activity']['bubble']['side'] == 'right'
        page.screenshot(path=str(shots / f'{prefix}-tilted.png'))
        slider.focus()
        page.keyboard.press('End')
        assert state(page)['activity']['tilt'] == 10
        assert state(page)['activity']['bubble']['side'] == 'left'
        page.keyboard.press('Home')
        assert state(page)['activity']['tilt'] == -10
        # Actual touch at the middle of the slider, rather than assigning its value.
        box = slider.bounding_box()
        page.touchscreen.tap(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        assert state(page)['activity']['level']
        assert state(page)['activity']['bubble']['x'] == 400
        assert state(page)['narration'] == 'bubble-level-balanced'
        page.screenshot(path=str(shots / f'{prefix}-balanced.png'))
        page.locator('#replay-button').tap()
        wait_until(page, "JSON.parse(window.render_game_to_text()).audio === 'playing'")
        page.locator('#activity-back').tap()
        assert state(page)['scene'] == 'how-things-work'
        page.locator('#adventures [data-scene="bubble-level"]').tap()
        expect(slider).to_be_visible()
        assert state(page)['activity']['level']
        page.locator('#reset-button').tap()
        assert state(page)['activity']['stage'] == 0
        assert not state(page)['activity']['discovered']
        assert state(page)['narration'] == 'bubble-level-start'
        page.locator('#home-button').tap()
        assert state(page)['scene'] == 'home'
        assert state(page)['audio'] == 'idle'
        assert not errors and not failed_requests and not remote_requests
    finally:
        context.close()


def assemble_bubble_level(page, base_url):
    page.goto(base_url)
    page.locator('#adventures [data-scene="how-things-work"]').tap()
    page.locator('#adventures [data-scene="bubble-level"]').tap()
    for label in ['Add liquid', 'Seal the tube', 'Fit the frame']:
        page.get_by_role('button', name=label, exact=True).tap()


def orientation_sample(page, beta, gamma, screen_angle=0):
    page.evaluate('''({beta, gamma, angle}) => {
        Object.defineProperty(screen, 'orientation', {configurable: true, value: {angle}});
        const event = new Event('deviceorientation');
        Object.defineProperties(event, {beta: {value: beta}, gamma: {value: gamma}});
        window.dispatchEvent(event);
    }''', {'beta': beta, 'gamma': gamma, 'angle': screen_angle})


@pytest.mark.parametrize('engine', ['chromium', 'webkit'])
def test_bubble_level_opt_in_motion_and_cleanup(browsers, base_url, engine):
    context = browsers[engine].new_context(viewport={'width': 390, 'height': 844}, has_touch=True)
    context.add_init_script('''
        window.motionRequests = 0;
        Object.defineProperty(window, 'DeviceOrientationEvent', {configurable: true, value: {
            requestPermission() { window.motionRequests++; return Promise.resolve('granted'); }
        }});
    ''')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    try:
        assemble_bubble_level(page, base_url)
        assert page.evaluate('window.motionRequests') == 0
        orientation_sample(page, 0, 10)
        assert state(page)['activity']['tilt'] == -8  # no sensor access before opt-in
        page.get_by_role('button', name='Tilt phone', exact=True).tap()
        assert page.evaluate('window.motionRequests') == 1
        assert state(page)['activity']['motion'] == 'waiting'
        # Each pose raises a different screen end, including both landscape directions.
        for beta, gamma, angle, expected in [(0, 8, 0, 'left'), (0, -8, 0, 'right'),
                                             (8, 0, 90, 'right'), (8, 0, 270, 'left'),
                                             (0, 8, 180, 'right')]:
            orientation_sample(page, beta, gamma, angle)
            assert state(page)['activity']['motion'] == 'on'
            assert state(page)['activity']['bubble']['side'] == expected
        orientation_sample(page, 0, None)
        assert state(page)['activity']['bubble']['side'] == 'right'  # ignore invalid sample
        orientation_sample(page, 0, 0.5)
        assert state(page)['activity']['level']  # small dead zone avoids jitter
        assert state(page)['narration'] == 'bubble-level-balanced'
        page.screenshot(path=str(ROOT / f'work/playwright/bubble-level/{engine}-phone-motion.png'))
        slider = page.get_by_role('slider', name='Tilt the level')
        slider.focus(); page.keyboard.press('End')
        assert state(page)['activity']['motion'] == 'off'
        orientation_sample(page, 0, -8)
        assert state(page)['activity']['tilt'] == 10  # slider takes over immediately
        page.get_by_role('button', name='Tilt phone', exact=True).tap()
        orientation_sample(page, 0, -8)
        page.locator('#activity-back').tap()
        menu_narration = state(page)['narration']
        page.wait_for_timeout(4200)  # no stale watchdog/narration after leaving
        assert state(page)['scene'] == 'how-things-work'
        assert state(page)['narration'] == menu_narration
        page.locator('#adventures [data-scene="bubble-level"]').tap()
        expect(slider).to_be_visible()
        assert state(page)['activity']['motion'] == 'off'
        assert state(page)['activity']['tilt'] == -8
        page.get_by_role('button', name='Tilt phone', exact=True).tap()
        orientation_sample(page, 0, 8)
        page.locator('#reset-button').tap()
        orientation_sample(page, 0, -8)
        assert state(page)['activity']['stage'] == 0
        assert state(page)['activity']['motion'] == 'off'
        assert not errors
    finally:
        context.close()


@pytest.mark.parametrize('failure', ['denied', 'unsupported', 'exception', 'no-readings', 'cancel-pending'])
def test_bubble_level_motion_falls_back_to_slider(browsers, base_url, failure):
    context = browsers['chromium'].new_context(viewport={'width': 1024, 'height': 600}, has_touch=True)
    permission = {
        'denied': "() => Promise.resolve('denied')",
        'unsupported': None,
        'exception': "() => Promise.reject(new Error('blocked'))",
        'no-readings': None,
        'cancel-pending': "() => new Promise(resolve => { window.finishMotionPermission = resolve; })",
    }[failure]
    mock = 'undefined' if failure == 'unsupported' else '{' + (f'requestPermission: {permission}' if permission else '') + '}'
    context.add_init_script(f"Object.defineProperty(window, 'DeviceOrientationEvent', {{configurable: true, value: {mock}}});")
    page = context.new_page()
    try:
        assemble_bubble_level(page, base_url)
        page.get_by_role('button', name='Tilt phone', exact=True).tap()
        if failure == 'no-readings':
            orientation_sample(page, None, None)
            page.wait_for_timeout(4200)
        elif failure == 'cancel-pending':
            page.locator('#reset-button').tap()
            page.evaluate("window.finishMotionPermission('granted')")
            page.wait_for_timeout(50)
            assert state(page)['activity']['stage'] == 0
            assert state(page)['activity']['motion'] == 'off'
            return
        expected = 'denied' if failure == 'denied' else 'unavailable'
        wait_until(page, f"JSON.parse(window.render_game_to_text()).activity.motion === '{expected}'")
        slider = page.get_by_role('slider', name='Tilt the level')
        slider.focus(); page.keyboard.press('End')
        assert state(page)['activity']['tilt'] == 10
        assert state(page)['activity']['motion'] == 'off'
    finally:
        context.close()


@pytest.mark.parametrize('engine,dimensions', [
    ('chromium', (1024, 600)), ('webkit', (600, 1024)),
    ('webkit', (390, 844)), ('webkit', (844, 390)),
])
def test_fog_mist_meadow_real_audio(browsers, base_url, engine, dimensions):
    """Cooling condenses drops; warming reverses it, including back/resume and reset."""
    context = browsers[engine].new_context(viewport={'width': dimensions[0], 'height': dimensions[1]}, has_touch=True)
    page = context.new_page()
    errors, failed, remote = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
    page.on('response', lambda response: failed.append(response.url) if response.status >= 400 else None)
    page.on('request', lambda request: remote.append(request.url) if not request.url.startswith(base_url) else None)
    shots = ROOT / 'work/playwright/fog-mist'
    shots.mkdir(parents=True, exist_ok=True)
    prefix = f'{engine}-{dimensions[0]}x{dimensions[1]}'
    try:
        page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
        page.screenshot(path=str(shots / f'{prefix}-home.png'))
        page.locator('#adventures [data-scene="weather"]').tap()
        page.locator('#adventures [data-scene="fog-mist"]').tap()
        cool = page.get_by_role('button', name='Cool the damp air', exact=True)
        warm = page.get_by_role('button', name='Warm the damp air', exact=True)
        expect(cool).to_be_visible()
        expect(warm).to_be_disabled()
        assert state(page)['activity']['weather'] == 'clear'
        assert state(page)['activity']['dropletsInCloseup'] == 0
        wait_until(page, "JSON.parse(window.render_game_to_text()).audio === 'playing'")
        for selector in ('.fm-weather button', '#replay-button, #reset-button, #activity-back, #home-button'):
            check_onscreen(page, selector)
        for button in (cool, warm):
            box = button.bounding_box()
            assert box['width'] >= 64 and box['height'] >= 64
        page.screenshot(path=str(shots / f'{prefix}-clear.png'))
        for weather, count in [('mist', 8), ('fog', 24)]:
            cool.tap()
            assert state(page)['activity']['weather'] == weather
            assert state(page)['activity']['dropletsInCloseup'] == count
            assert not state(page)['activity']['vaporVisible']
            assert state(page)['narration'] == f'fog-mist-{weather}'
            wait_until(page, "JSON.parse(window.render_game_to_text()).audio === 'playing'")
            page.evaluate('window.advanceTime(700)')
            page.screenshot(path=str(shots / f'{prefix}-{weather}.png'))
        expect(cool).to_be_disabled()
        assert state(page)['activity']['discovered']
        page.locator('#replay-button').tap()
        assert state(page)['narration'] == 'fog-mist-fog'
        page.locator('#activity-back').tap()
        assert state(page)['scene'] == 'weather'
        page.locator('#adventures [data-scene="fog-mist"]').tap()
        expect(cool).to_be_visible()
        assert state(page)['activity']['weather'] == 'fog'
        warm.tap()
        assert state(page)['activity']['weather'] == 'mist'
        assert state(page)['narration'] == 'fog-mist-warming'
        warm.tap()
        assert state(page)['activity']['weather'] == 'clear'
        assert state(page)['activity']['dropletsInCloseup'] == 0
        assert state(page)['narration'] == 'fog-mist-clear'
        expect(warm).to_be_disabled()
        # Keyboard activates the same controls. Reduced motion keeps the mist still.
        page.emulate_media(reduced_motion='reduce')
        cool.press('Enter')
        before = page.locator('.fm-drift').get_attribute('transform')
        page.evaluate('window.advanceTime(1000)')
        assert page.locator('.fm-drift').get_attribute('transform') == before
        page.locator('#reset-button').tap()
        assert state(page)['activity']['weather'] == 'clear'
        assert not state(page)['activity']['discovered']
        assert state(page)['narration'] == 'fog-mist-start'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('#home-button').tap()
        assert state(page)['scene'] == 'home'
        assert not errors and not failed and not remote
    finally:
        context.close()


@pytest.mark.parametrize('engine,dimensions', [
    ('chromium', (1024, 600)), ('webkit', (600, 1024)),
    ('webkit', (390, 844)), ('webkit', (844, 390)),
])
def test_hazardous_waste_journeys_real_audio(browsers, base_url, engine, dimensions):
    """Two wastes share check/sort steps but reach different destinations."""
    context = browsers[engine].new_context(viewport={'width': dimensions[0], 'height': dimensions[1]}, has_touch=True)
    page = context.new_page()
    errors, failed, remote = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
    page.on('response', lambda response: failed.append(response.url) if response.status >= 400 else None)
    page.on('request', lambda request: remote.append(request.url) if not request.url.startswith(base_url) else None)
    shots = ROOT / 'work/playwright/hazardous-waste'
    shots.mkdir(parents=True, exist_ok=True)
    prefix = f'{engine}-{dimensions[0]}x{dimensions[1]}'
    try:
        page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
        page.screenshot(path=str(shots / f'{prefix}-home.png'))
        if state(page)['library']['newest'] == 'hazardous-waste':
            page.locator('#featured [data-scene="hazardous-waste"]').tap()
        else:
            page.locator('#adventures [data-scene="how-things-work"]').tap()
            page.locator('#adventures [data-scene="hazardous-waste"]').tap()
        expect(page.locator('.hw-choices')).to_be_visible()
        assert state(page)['activity']['phase'] == 'choose'
        wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
        check_onscreen(page, '.hw-choices button, #replay-button, #reset-button, #activity-back, #home-button')
        stage_box = page.locator('#module-stage').bounding_box()
        for control in page.locator('.hw-choices button').all():
            box = control.bounding_box()
            assert box['y'] + box['height'] <= stage_box['y'] + stage_box['height'] + 1
        for button in page.locator('.hw-choices button').all():
            box = button.bounding_box()
            assert box['width'] >= 64 and box['height'] >= 64
        page.screenshot(path=str(shots / f'{prefix}-choose.png'))
        for item, destination in [('oil', 'oil recycling facility'), ('garden', 'special treatment facility')]:
            page.locator(f'[data-item="{item}"]').tap()
            assert state(page)['activity']['phase'] == 'check'
            assert state(page)['activity']['containersSealed']
            assert state(page)['narration'] == 'hazardous-waste-check'
            wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
            check_onscreen(page, '.hw-actions button')
            page.screenshot(path=str(shots / f'{prefix}-{item}-check.png'))
            page.get_by_role('button', name='Watch the worker sort it', exact=True).tap()
            assert state(page)['activity']['phase'] == 'sort'
            assert state(page)['activity']['destination'] is None
            assert state(page)['narration'] == 'hazardous-waste-sort'
            page.screenshot(path=str(shots / f'{prefix}-{item}-sort.png'))
            # Back/resume keeps the current sealed container in its own group.
            page.locator('#activity-back').tap()
            assert state(page)['scene'] == 'how-things-work'
            page.locator('#adventures [data-scene="hazardous-waste"]').tap()
            expect(page.locator('.hw-actions')).to_be_visible()
            assert state(page)['activity']['phase'] == 'sort'
            assert state(page)['activity']['selected'] == item
            page.get_by_role('button', name='Follow the truck', exact=True).tap()
            assert state(page)['activity']['destination'] == destination
            assert state(page)['narration'] == f'hazardous-waste-{item}'
            wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
            page.wait_for_timeout(1100)
            check_onscreen(page, '.hw-actions button, #replay-button, #reset-button')
            page.screenshot(path=str(shots / f'{prefix}-{item}-destination.png'))
            page.locator('#replay-button').tap()
            assert state(page)['narration'] == f'hazardous-waste-{item}'
            page.get_by_role('button', name='Try another trip', exact=True).tap()
        assert set(state(page)['activity']['visited']) == {'oil', 'garden'}
        assert page.locator('.hw-choices b').all_text_contents() == ['✓', '✓']
        page.screenshot(path=str(shots / f'{prefix}-both-discovered.png'))
        # Choose/reset are available midway too; keyboard uses the same buttons.
        page.emulate_media(reduced_motion='reduce')
        page.locator('[data-item="oil"]').press('Enter')
        page.get_by_role('button', name='Watch the worker sort it', exact=True).press('Enter')
        page.get_by_role('button', name='Follow the truck', exact=True).press('Enter')
        assert page.locator('.hw-truck').evaluate('el => getComputedStyle(el).animationName') == 'none'
        page.get_by_role('button', name='Choose another container', exact=True).tap()
        assert state(page)['activity']['phase'] == 'choose'
        page.locator('[data-item="garden"]').tap()
        page.locator('#reset-button').tap()
        assert state(page)['activity']['phase'] == 'choose'
        assert not state(page)['activity']['visited']
        assert state(page)['narration'] == 'hazardous-waste-start'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('#home-button').tap()
        assert state(page)['scene'] == 'home'
        assert not errors and not failed and not remote
    finally:
        context.close()


@pytest.mark.parametrize('engine,dimensions', [
    ('chromium', (1024, 600)), ('webkit', (600, 1024)),
    ('webkit', (390, 844)), ('webkit', (844, 390)),
])
def test_hail_growth_and_fall_real_audio(browsers, base_url, engine, dimensions):
    """Ice grows, falls at its support limit, and can also fall early; preserve/resume both discoveries."""
    context = browsers[engine].new_context(viewport={'width': dimensions[0], 'height': dimensions[1]}, has_touch=True)
    page = context.new_page()
    errors, failed, remote = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
    page.on('response', lambda response: failed.append(response.url) if response.status >= 400 else None)
    page.on('request', lambda request: remote.append(request.url) if not request.url.startswith(base_url) else None)
    page.add_init_script('''
      window.__hailAudio = [];
      const HailOriginalAudio = window.Audio;
      window.Audio = function(...args) {
        const audio = new HailOriginalAudio(...args);
        window.__hailAudio.push(audio); return audio;
      };
    ''')
    shots = ROOT / 'work/playwright/hail'
    shots.mkdir(parents=True, exist_ok=True)
    prefix = f'{engine}-{dimensions[0]}x{dimensions[1]}'
    try:
        page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
        page.screenshot(path=str(shots / f'{prefix}-home.png'))
        open_category_activity(page, 'weather', 'hail')
        lift, fall = page.locator('.hail-lift'), page.locator('.hail-fall')
        expect(lift).to_be_visible(); expect(fall).to_be_disabled()
        assert state(page)['activity']['material'] == 'liquid water'
        wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
        wait_until(page, 'window.__hailAudio.some(audio => audio.currentTime > .05)')
        for selector in ('.hail-controls button', '#replay-button, #reset-button, #activity-back, #home-button'):
            check_onscreen(page, selector)
        for button in (lift, fall):
            box = button.bounding_box()
            assert box['width'] >= 64 and box['height'] >= 64
        page.screenshot(path=str(shots / f'{prefix}-water.png'))
        lift.tap()
        assert state(page)['activity']['size'] == 1
        assert state(page)['activity']['material'] == 'ice'
        assert state(page)['narration'] == 'hail-ice'
        expect(fall).to_be_enabled()
        page.screenshot(path=str(shots / f'{prefix}-ice.png'))
        lift.tap()
        assert state(page)['activity']['iceLayers'] == 2
        assert state(page)['narration'] == 'hail-grow'
        page.screenshot(path=str(shots / f'{prefix}-growing.png'))
        page.locator('#activity-back').tap()
        assert state(page)['scene'] == 'weather'
        page.locator('#adventures [data-scene="hail"]').tap()
        expect(lift).to_be_visible()
        assert state(page)['activity']['size'] == 2
        lift.tap()
        assert state(page)['activity']['size'] == 3
        assert state(page)['narration'] == 'hail-heavy'
        page.evaluate('advanceTime(1300)')
        assert state(page)['activity']['phase'] == 'ground'
        assert state(page)['activity']['discoveries'] == {'small':False, 'big':True}
        expect(fall).to_be_disabled()
        page.screenshot(path=str(shots / f'{prefix}-big-hail.png'))
        page.locator('#replay-button').tap()
        assert state(page)['narration'] == 'hail-heavy'
        wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
        lift.tap()
        assert state(page)['activity']['phase'] == 'seed'
        assert state(page)['activity']['discoveries']['big']
        lift.tap(); fall.tap()
        assert state(page)['narration'] == 'hail-fall'
        page.evaluate('advanceTime(1300)')
        assert state(page)['activity']['phase'] == 'ground'
        assert state(page)['activity']['size'] == 1
        assert state(page)['activity']['discoveries'] == {'small':True, 'big':True}
        page.screenshot(path=str(shots / f'{prefix}-both-discovered.png'))
        page.locator('#activity-back').tap()
        page.locator('#adventures [data-scene="hail"]').tap()
        expect(lift).to_be_visible()
        assert state(page)['activity']['discoveries'] == {'small':True, 'big':True}
        page.locator('#reset-button').tap()
        assert state(page)['activity']['size'] == 0
        assert state(page)['activity']['discoveries'] == {'small':False, 'big':False}
        assert state(page)['narration'] == 'hail-start'
        # Reset during falling cancels the old landing; reduced motion skips travel.
        lift.tap(); fall.tap(); page.locator('#reset-button').tap()
        page.evaluate('advanceTime(2000)')
        assert state(page)['activity']['phase'] == 'seed'
        page.emulate_media(reduced_motion='reduce')
        lift.press('Enter'); lift.press('Enter'); lift.press('Enter')
        assert state(page)['activity']['phase'] == 'ground'
        assert state(page)['activity']['size'] == 3
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('#home-button').tap()
        assert state(page)['scene'] == 'home'
        assert not errors and not failed and not remote
    finally:
        context.close()


@pytest.mark.parametrize('engine,dimensions', [
    ('chromium', (1024, 600)), ('webkit', (600, 1024)),
    ('webkit', (390, 844)), ('webkit', (844, 390)),
])
def test_before_dinosaurs_time_wheel_real_audio(browsers, base_url, engine, dimensions):
    """Travel both ways through ordered snapshots, collect discoveries and preserve/reset progress."""
    context = browsers[engine].new_context(viewport={'width': dimensions[0], 'height': dimensions[1]}, has_touch=True)
    page = context.new_page()
    errors, failed, remote = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
    page.on('response', lambda response: failed.append(response.url) if response.status >= 400 else None)
    page.on('request', lambda request: remote.append(request.url) if not request.url.startswith(base_url) else None)
    page.add_init_script('''
      window.__ancientAudio = [];
      const AncientOriginalAudio = window.Audio;
      window.Audio = function(...args) {
        const audio = new AncientOriginalAudio(...args);
        window.__ancientAudio.push(audio); return audio;
      };
    ''')
    shots = ROOT / 'work/playwright/before-dinosaurs'
    shots.mkdir(parents=True, exist_ok=True)
    prefix = f'{engine}-{dimensions[0]}x{dimensions[1]}'
    try:
        page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
        page.screenshot(path=str(shots / f'{prefix}-home.png'))
        open_category_activity(page, 'prehistoric-life', 'before-dinosaurs')
        older, newer, scene = page.locator('.before-older'), page.locator('.before-newer'), page.locator('.before-scene')
        expect(older).to_be_visible(); expect(newer).to_be_disabled()
        assert state(page)['activity']['world'] == 'sail'
        assert state(page)['narration'] == 'before-dinosaurs-start'
        wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
        wait_until(page, 'window.__ancientAudio.some(audio => audio.currentTime > .05)')
        for selector in ('.before-controls > button, .before-scene', '#replay-button, #reset-button, #activity-back, #home-button'):
            check_onscreen(page, selector)
        for button in (older, newer):
            box = button.bounding_box()
            assert box['width'] >= 64 and box['height'] >= 64
        scene.tap()
        assert state(page)['narration'] == 'before-dinosaurs-sail'
        page.evaluate('advanceTime(300)')
        assert state(page)['activity']['animating']
        page.screenshot(path=str(shots / f'{prefix}-sail.png'))
        older.tap()
        assert state(page)['activity']['world'] == 'forest'
        assert state(page)['narration'] == 'before-dinosaurs-forest'
        wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
        page.evaluate('advanceTime(300)')
        page.screenshot(path=str(shots / f'{prefix}-forest.png'))
        # Leaving and returning preserves the time and discoveries.
        page.locator('#activity-back').tap()
        assert state(page)['scene'] == 'prehistoric-life'
        page.locator('#adventures [data-scene="before-dinosaurs"]').tap()
        expect(older).to_be_visible()
        assert state(page)['activity']['world'] == 'forest'
        assert state(page)['activity']['visited'] == [False,False,True,True]
        older.tap()
        assert state(page)['activity']['world'] == 'sea'
        assert state(page)['narration'] == 'before-dinosaurs-sea'
        wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
        page.evaluate('advanceTime(300)')
        page.screenshot(path=str(shots / f'{prefix}-sea.png'))
        older.tap()
        assert state(page)['activity']['world'] == 'microbes'
        assert state(page)['activity']['complete']
        assert state(page)['narration'] == 'before-dinosaurs-microbes'
        expect(older).to_be_disabled(); expect(newer).to_be_enabled()
        wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
        page.screenshot(path=str(shots / f'{prefix}-microbes-complete.png'))
        page.locator('#replay-button').tap()
        assert state(page)['narration'] == 'before-dinosaurs-microbes'
        newer.tap(); newer.tap(); newer.tap()
        assert state(page)['activity']['world'] == 'sail'
        assert state(page)['activity']['complete']
        expect(newer).to_be_disabled()
        page.locator('#reset-button').tap()
        assert state(page)['activity']['visited'] == [False,False,False,True]
        assert not state(page)['activity']['complete']
        assert state(page)['narration'] == 'before-dinosaurs-start'
        page.emulate_media(reduced_motion='reduce')
        older.press('Enter')
        assert state(page)['activity']['world'] == 'forest'
        scene.press('Enter')
        page.evaluate('advanceTime(400)')
        transform = page.locator('.before-insect').get_attribute('transform')
        assert transform.endswith('translate(0 0)')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('#home-button').tap()
        assert state(page)['scene'] == 'home'
        assert not errors and not failed and not remote
    finally:
        context.close()


@pytest.mark.parametrize('engine,dimensions', [
    ('chromium', (1024, 600)), ('webkit', (600, 1024)),
    ('webkit', (390, 844)), ('webkit', (844, 390)),
])
def test_air_food_two_paths_real_audio(browsers, base_url, engine, dimensions):
    """Air goes in/out; swallowing protects the airway, routes food, and preserves/resets discovery."""
    context = browsers[engine].new_context(viewport={'width': dimensions[0], 'height': dimensions[1]}, has_touch=True)
    page = context.new_page()
    errors, failed, remote = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('response', lambda r: failed.append(r.url) if r.status >= 400 else None)
    page.on('request', lambda r: remote.append(r.url) if not r.url.startswith(base_url) else None)
    page.add_init_script('''window.__tubesAudio=[]; const TubesAudio=window.Audio;
      window.Audio=function(...args){const a=new TubesAudio(...args); window.__tubesAudio.push(a);return a;};''')
    shots = ROOT / 'work/playwright/air-food'; shots.mkdir(parents=True, exist_ok=True)
    prefix = f'{engine}-{dimensions[0]}x{dimensions[1]}'
    def clip_playing(clip):
        wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
        wait_until(page, f"window.__tubesAudio.some(a => a.src.includes('{clip}.wav') && !a.paused && a.currentTime > .05)")
    try:
        page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
        page.screenshot(path=str(shots / f'{prefix}-home.png'))
        open_category_activity(page, 'my-body', 'air-food')
        air, food = page.locator('[data-route="air"]'), page.locator('[data-route="food"]')
        expect(air).to_be_visible(); clip_playing('air-food-start')
        check_onscreen(page, '.tubes-controls button, #replay-button, #reset-button, #activity-back, #home-button')
        for button in (air, food):
            box = button.bounding_box(); assert box['width'] >= 64 and box['height'] >= 64
        page.screenshot(path=str(shots / f'{prefix}-start.png'))
        air.tap(); clip_playing('air-food-air')
        assert state(page)['activity']['airDirection'] == 'in'
        expect(food).to_be_disabled()
        page.evaluate('advanceTime(4000)')
        assert state(page)['activity']['airDirection'] == 'out'
        assert state(page)['activity']['gate'] == 'open for air'
        page.screenshot(path=str(shots / f'{prefix}-air.png'))
        page.evaluate('advanceTime(8000)')
        assert state(page)['activity']['destination'] == 'lungs'
        assert state(page)['activity']['found'] == {'air': True, 'food': False}
        food.tap(); clip_playing('air-food-food')
        page.evaluate('advanceTime(2200)')
        assert state(page)['activity']['gate'] == 'covering airway'
        assert state(page)['activity']['breathingPaused']
        expect(air).to_be_disabled()
        assert page.locator('.tubes-air-dots').get_attribute('visibility') == 'hidden'
        page.screenshot(path=str(shots / f'{prefix}-flap.png'))
        # Leave mid-swallow and return: saved progress resumes without stale timers.
        page.locator('#activity-back').tap()
        assert state(page)['scene'] == 'my-body'
        page.locator('#adventures [data-scene="air-food"]').tap()
        expect(food).to_be_visible()
        assert state(page)['activity']['route'] == 'food'
        assert state(page)['activity']['gate'] == 'covering airway'
        page.evaluate('advanceTime(10000)')
        assert state(page)['activity']['destination'] == 'stomach'
        assert state(page)['activity']['gate'] == 'open for air'
        assert state(page)['activity']['complete']
        assert state(page)['activity']['found'] == {'air': True, 'food': True}
        page.screenshot(path=str(shots / f'{prefix}-both.png'))
        page.locator('#replay-button').tap()
        # Entry narrates the introduction on resume; tap food to replay its journey.
        food.tap(); clip_playing('air-food-food')
        page.locator('#replay-button').tap(); assert state(page)['narration'] == 'air-food-food'
        page.locator('#reset-button').tap(); page.evaluate('advanceTime(12000)')
        assert state(page)['activity']['route'] is None
        assert state(page)['activity']['found'] == {'air': False, 'food': False}
        assert state(page)['narration'] == 'air-food-start'
        page.emulate_media(reduced_motion='reduce')
        food.press('Enter')
        assert state(page)['activity']['destination'] == 'stomach'
        air.press('Enter')
        assert state(page)['activity']['complete']
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('#home-button').tap(); assert state(page)['scene'] == 'home'
        assert not errors and not failed and not remote, (errors, failed, remote)
    finally:
        context.close()


@pytest.mark.parametrize('engine,dimensions', [
    ('chromium', (1024, 600)), ('webkit', (600, 1024)),
    ('webkit', (390, 844)), ('webkit', (844, 390)),
])
def test_nose_mucus_catch_carry_real_audio(browsers, base_url, engine, dimensions):
    """Trap dust, carry it toward the throat, retain mucus, resume and reset safely."""
    context = browsers[engine].new_context(viewport={'width':dimensions[0], 'height':dimensions[1]}, has_touch=True)
    page = context.new_page()
    errors, failed, remote = [], [], []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('response', lambda r: failed.append(r.url) if r.status >= 400 else None)
    page.on('request', lambda r: remote.append(r.url) if not r.url.startswith(base_url) else None)
    page.add_init_script('''window.__noseAudio=[]; const NoseAudio=window.Audio;
      window.Audio=function(...args){const a=new NoseAudio(...args);window.__noseAudio.push(a);return a;};''')
    shots = ROOT / 'work/playwright/nose-mucus'; shots.mkdir(parents=True, exist_ok=True)
    prefix = f'{engine}-{dimensions[0]}x{dimensions[1]}'
    def clip_playing(clip):
        wait_until(page, "JSON.parse(render_game_to_text()).audio === 'playing'")
        wait_until(page, f"window.__noseAudio.some(a => a.src.includes('{clip}.wav') && !a.paused && a.currentTime > .05)")
    try:
        page.goto(base_url); page.wait_for_selector('body[data-ready="true"]')
        page.screenshot(path=str(shots / f'{prefix}-home.png'))
        open_category_activity(page, 'my-body', 'nose-mucus')
        puff, sweep = page.locator('[data-mucus="puff"]'), page.locator('[data-mucus="sweep"]')
        expect(puff).to_be_visible(); expect(sweep).to_be_disabled()
        clip_playing('nose-mucus-start')
        assert state(page)['activity']['ingredients'] == ['mostly water','mucin proteins','salts']
        check_onscreen(page, '.mucus-controls button, #replay-button, #reset-button, #activity-back, #home-button')
        for button in (puff, sweep):
            box = button.bounding_box(); assert box['width'] >= 64 and box['height'] >= 64
        page.screenshot(path=str(shots / f'{prefix}-start.png'))
        puff.tap(); clip_playing('nose-mucus-trap')
        expect(puff).to_be_disabled(); expect(sweep).to_be_disabled()
        page.evaluate('advanceTime(2800)')
        assert state(page)['activity']['phase'] == 'caught'
        assert state(page)['activity']['trapped'] == 6
        expect(sweep).to_be_enabled()
        page.screenshot(path=str(shots / f'{prefix}-caught.png'))
        sweep.tap(); clip_playing('nose-mucus-sweep')
        page.evaluate('advanceTime(800)')
        assert state(page)['activity']['phase'] == 'sweeping'
        page.screenshot(path=str(shots / f'{prefix}-sweeping.png'))
        page.locator('#activity-back').tap()
        assert state(page)['scene'] == 'my-body'
        page.locator('#adventures [data-scene="nose-mucus"]').tap()
        expect(puff).to_be_visible()
        assert state(page)['activity']['phase'] == 'sweeping'
        page.evaluate('advanceTime(4000)')
        activity = state(page)['activity']
        assert activity['phase'] == 'ready' and activity['trapped'] == 0
        assert activity['complete'] and activity['mucusPresent']
        expect(puff).to_be_enabled(); expect(sweep).to_be_disabled()
        page.screenshot(path=str(shots / f'{prefix}-complete.png'))
        puff.tap(); page.evaluate('advanceTime(2800)'); sweep.tap()
        page.locator('#replay-button').tap()
        assert state(page)['narration'] == 'nose-mucus-sweep'
        # Reset during motion cannot leak a late completion into the new round.
        page.locator('#reset-button').tap(); page.evaluate('advanceTime(5000)')
        assert state(page)['activity']['phase'] == 'ready'
        assert state(page)['activity']['found'] == {'trap':False,'sweep':False}
        assert state(page)['narration'] == 'nose-mucus-start'
        page.emulate_media(reduced_motion='reduce')
        puff.press('Enter'); assert state(page)['activity']['phase'] == 'caught'
        sweep.press('Enter'); assert state(page)['activity']['complete']
        assert not state(page)['activity']['moving']
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.locator('#home-button').tap(); assert state(page)['scene'] == 'home'
        assert not errors and not failed and not remote, (errors,failed,remote)
    finally:
        context.close()


@pytest.mark.parametrize('engine,dimensions', [
    ('chromium', (1024, 600)), ('webkit', (600, 1024)),
    ('webkit', (390, 844)), ('webkit', (844, 390)),
])
def test_power_line_transformer_lights_the_house(browsers, base_url, engine, dimensions):
    context = browsers[engine].new_context(
        viewport={'width': dimensions[0], 'height': dimensions[1]}, has_touch=True
    )
    page = context.new_page()
    failures = []
    page.on('pageerror', lambda error: failures.append(str(error)))
    page.on('console', lambda msg: failures.append(msg.text) if msg.type == 'error' else None)
    page.on('response', lambda response: failures.append(response.url) if response.status >= 400 else None)
    page.add_init_script('''window.transformerAudio = [];
        const NativeAudio = window.Audio;
        window.Audio = function (...args) {
            const audio = new NativeAudio(...args);
            window.transformerAudio.push(audio);
            return audio;
        };
    ''')
    shots = ROOT / 'work/playwright/power-line-transformer'
    shots.mkdir(parents=True, exist_ok=True)
    prefix = f'{engine}-{dimensions[0]}x{dimensions[1]}'

    def clip_playing(clip):
        wait_until(page, f"""window.transformerAudio.some(audio =>
            audio.src.includes('power-line-transformer-{clip}.wav') &&
            !audio.paused && audio.currentTime > .05)""")

    try:
        page.goto(base_url)
        page.wait_for_selector('body[data-ready="true"]')
        page.screenshot(path=str(shots / f'{prefix}-featured.png'))
        open_category_activity(page, 'how-things-work', 'power-line-transformer')
        peek = page.get_by_role('button', name='Peek inside')
        light = page.get_by_role('button', name='Light the house')
        lamp = page.locator('.transformer-cutaway .transformer-lamp')
        expect(peek).to_be_visible()
        assert state(page)['activity']['view'] == 'street'
        expect(lamp).to_be_hidden()
        clip_playing('start')
        check_onscreen(page, '.transformer-controls button, #replay-button, #reset-button, #activity-back')
        for button in (peek, light):
            assert button.bounding_box()['height'] >= 64
        page.screenshot(path=str(shots / f'{prefix}-street.png'))

        peek.tap()
        clip_playing('inside')
        activity = state(page)['activity']
        assert activity['insideVisible'] and activity['magneticFieldMoving']
        assert activity['turns']['house'] < activity['turns']['powerLine']
        reversed_direction = page.evaluate("""() => {
            const arrows = document.querySelector('.transformer-field');
            const before = arrows.getAttribute('transform');
            advanceTime(1600);
            return Boolean(before) && before !== arrows.getAttribute('transform');
        }""")
        assert reversed_direction
        expect(lamp).to_be_hidden()
        page.screenshot(path=str(shots / f'{prefix}-inside.png'))

        light.tap()
        clip_playing('home')
        assert state(page)['activity']['lampLit']
        expect(lamp).to_be_visible()
        page.screenshot(path=str(shots / f'{prefix}-lit.png'))
        page.locator('#replay-button').tap()
        assert state(page)['narration'] == 'power-line-transformer-home'
        clip_playing('home')

        page.locator('#activity-back').tap()
        assert state(page)['scene'] == 'how-things-work'
        page.locator('#adventures [data-scene="power-line-transformer"]').tap()
        expect(lamp).to_be_visible()
        assert state(page)['activity']['lampLit']

        page.locator('#reset-button').tap()
        assert state(page)['activity']['view'] == 'street'
        assert not state(page)['activity']['lampLit']
        clip_playing('start')
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_function("matchMedia('(prefers-reduced-motion: reduce)').matches")
        peek.press('Enter')
        assert not state(page)['activity']['magneticFieldMoving']
        expect(page.locator('.transformer-field-still')).to_be_visible()
        light.press('Enter')
        expect(lamp).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not failures, failures
    finally:
        context.close()


@pytest.mark.parametrize('engine,dimensions', [
    ('chromium', (1024, 600)), ('webkit', (600, 1024)),
    ('webkit', (390, 844)), ('webkit', (844, 390)),
])
def test_bruise_bump_and_fade(browsers, base_url, engine, dimensions):
    context = browsers[engine].new_context(
        viewport={'width': dimensions[0], 'height': dimensions[1]}, has_touch=True
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.on('response', lambda response: errors.append(response.url) if response.status >= 400 else None)
    page.add_init_script('''window.bruiseAudio = [];
        const NativeAudio = window.Audio;
        window.Audio = function (...args) {
            const audio = new NativeAudio(...args);
            window.bruiseAudio.push(audio);
            return audio;
        };
    ''')
    shots = ROOT / 'work/playwright/bruise'
    shots.mkdir(parents=True, exist_ok=True)
    prefix = f'{engine}-{dimensions[0]}x{dimensions[1]}'

    def clip_playing(clip):
        wait_until(page, f"""window.bruiseAudio.some(audio =>
            audio.src.includes('bruise-{clip}.wav') && !audio.paused && audio.currentTime > .05)""")

    try:
        page.goto(base_url)
        page.wait_for_selector('body[data-ready="true"]')
        open_category_activity(page, "my-body", "bruise")
        bruise_card = page.locator('#adventures [data-scene="bruise"]')
        bump = page.get_by_role('button', name='Pretend bump')
        time_passes = page.get_by_role('button', name='Time passes')
        expect(bump).to_be_enabled()
        expect(time_passes).to_be_disabled()
        clip_playing('start')
        check_onscreen(page, '.bruise-controls button, #replay-button, #reset-button, #activity-back')
        assert min(bump.bounding_box()['height'], time_passes.bounding_box()['height']) >= 64
        page.screenshot(path=str(shots / f'{prefix}-start.png'))

        bump.tap()
        clip_playing('bump')
        assert state(page)['activity'] == {
            'stage': 'bump', 'vesselLeaking': True, 'mark': 'purple', 'skinIntact': True,
        }
        expect(page.locator('.bruise-leak')).to_be_visible()
        expect(bump).to_be_disabled()
        check_onscreen(page, '.bruise-controls button')
        page.screenshot(path=str(shots / f'{prefix}-bump.png'), animations='disabled')

        time_passes.tap()
        clip_playing('fade')
        expect(page.locator('.bruise-gold')).to_be_visible()
        expect(page.locator('.bruise-leak')).to_be_hidden()
        assert not state(page)['activity']['vesselLeaking']
        page.screenshot(path=str(shots / f'{prefix}-fade.png'))
        page.locator('#activity-back').tap()
        bruise_card.tap()
        expect(page.locator('.bruise-gold')).to_be_visible()
        assert state(page)['activity']['stage'] == 'fade'

        time_passes.tap()
        clip_playing('clear')
        assert state(page)['activity']['mark'] == 'none'
        expect(page.locator('.bruise-spot').first).to_be_hidden()
        expect(page.locator('.bruise-healed-art')).to_be_visible()
        expect(time_passes).to_be_disabled()
        expect(bump).to_be_enabled()
        page.screenshot(path=str(shots / f'{prefix}-clear.png'))
        page.locator('#replay-button').tap()
        clip_playing('clear')

        page.locator('#reset-button').tap()
        clip_playing('start')
        assert state(page)['activity']['stage'] == 'start'
        expect(time_passes).to_be_disabled()
        page.emulate_media(reduced_motion='reduce')
        bump.press('Enter')
        expect(page.locator('.bruise-leak')).to_be_visible()
        assert page.locator('.bruise-leak').evaluate('node => getComputedStyle(node).animationName') == 'none'
        time_passes.press('Enter')
        assert state(page)['activity']['stage'] == 'fade'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
    finally:
        context.close()
