"""Whole-app tests T01 to T89, against the Firebase emulator. Run: npm run test:app

Needs Java, the firebase CLI and Python Playwright. Options, set as environment variables:
BROWSER=chromium|firefox|webkit, MODE=start|dev, CHROMIUM=<path>, ONLY=T06,T12, SHOTS=<folder>, SKIP_BUILD=1
"""
import json, os, re, subprocess, sys, time, traceback, urllib.error, urllib.request
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
from support import *

URL, BARE = 'http://localhost:3100', 'http://localhost:3101'
BROWSER, MODE = os.getenv('BROWSER', 'chromium'), os.getenv('MODE', 'start')
PASSWORD = ' Orbit-test 42 '  # Spaces at both ends: the form must not trim a password.
STORE_CALLS = re.compile(r'127\.0\.0\.1:8080')
TESTS, RESULTS = [], []
BANK = json.loads(subprocess.run(['node', '--no-warnings', '--experimental-strip-types', '--input-type=module', '-e', "import('./src/learn/questions.ts').then((m) => console.log(JSON.stringify(m.QUESTIONS)))"],
                                 cwd=Path(__file__).parent.parent, capture_output=True, check=True, encoding='utf8').stdout)


def test(code, title):
    return lambda fn: TESTS.append((code, title, fn)) or fn


class App:
    """One fresh browser profile."""
    def __init__(self, browser, **options):
        self.context = browser.new_context(**{'viewport': {'width': 1366, 'height': 768}, **options})
        # The home loading screen shows once per visit and would catch the first click; the tests start as somebody who has seen it.
        self.context.add_init_script("try { sessionStorage.setItem('phycode-welcomed', '1') } catch (e) {}")
        self.page = self.context.new_page()
        self.page.set_default_timeout(15000)
        self.problems, self.requests = [], []
        self.page.on('pageerror', lambda e: self.problems.append(f'page error: {e}'))
        self.page.on('console', lambda m: self.problems.append(f"console: {m.text} {m.location.get('url', '')}")
                     # The embedded YouTube player logs its own cookie messages in Firefox. They are not ours.
                     if m.type == 'error' and 'youtube.com' not in m.text + m.location.get('url', '') else None)
        self.page.on('request', lambda r: self.requests.append((r.method, r.url)))

    def go(self, path, base=URL):
        response = self.page.goto(base + path)
        # Wait for React, so that the first click is not lost.
        self.page.wait_for_function("() => { const n = document.querySelector('#__next'); return !n || Object.keys(n).some(k => k.startsWith('__react')) }")
        return response

    def open(self, name='login', path='/'):
        # The menu has only "Sign in" since accounts became optional; a new account starts from /register.
        if name == 'register': self.go('/register')
        else:
            self.go(path)
            self.page.get_by_role('navigation', name='Main').get_by_role('link', name='Sign in').click()
        self.page.wait_for_url(re.compile(f'/{name}([?]|$)'))
        expect(self.form).to_be_visible()

    @property
    def form(self): return self.page.get_by_test_id('auth-form')

    @property
    def dialog(self): return self.page.get_by_role('dialog')

    @property
    def notice(self): return self.page.get_by_test_id('form-notice')

    def fill(self, **fields):
        for name, value in fields.items(): self.page.fill(f'#{name}', value)

    def submit(self): self.form.locator('button[type=submit]').click()

    def login(self, email, password=PASSWORD, path='/'):
        self.open('login', path)
        self.fill(email=email, password=password)
        self.submit()
        # Sign-in against the emulator plus the profile read took 5 to 8 s on this PC while the 3D home page loads.
        # Allow 15 s, and print every slow one so that it is seen, not hidden.
        started = time.time()
        expect(self.form).to_have_count(0, timeout=15000)
        if time.time() - started > 5: print(f'     slow sign-in: {time.time() - started:.1f} s on {path}', flush=True)

    def logout(self):
        button = self.page.get_by_role('button', name='Log out')
        account = self.page.get_by_test_id('account')
        expect(button.or_(account).first).to_be_visible()  # The log out page shows the button itself.
        if not button.count(): account.click()
        button.first.click()
        # While signing out the button reads 'Logging out…'; wait until it is gone too, or the next page can still find the old session.
        expect(self.page.get_by_role('button', name=re.compile(r'^Log(ging)? out')).or_(account)).to_have_count(0)

    def calls(self, name):
        return [u for m, u in self.requests if name in u and m == 'POST']


def new_user(name, profile=None):
    email = f'{name}-{time.time_ns()}@example.com'
    uid = create_account(email, PASSWORD, name)
    if profile is not None: put(f'users/{uid}', profile)
    return email, uid


def until(check, seconds=10):
    end = time.time() + seconds
    while time.time() < end:
        value = check()
        if value: return value
        time.sleep(.2)
    raise AssertionError('Condition was not reached')


@test('T01', 'Home opens')
def _(a):
    assert a.go('/').status == 200
    expect(a.page.get_by_role('heading', level=1)).to_contain_text('change the universe')
    expect(a.page.get_by_role('heading', name='Can your code escape Earth?')).to_be_visible()


HOME = re.compile(r'^[a-z]+://[^/]+/([?#].*)?$')


@test('T02', 'Signed-out student reaches the welcome page, with no trap in Back')
def _(a):
    a.go('/dsa')
    a.go('/')
    a.page.wait_for_url(HOME)
    a.page.go_back()
    a.page.wait_for_url('**/dsa')


@test('T03', 'Sign-in opens on every page with a navbar')
def _(a):
    for path in ('/auth', '/dsa', '/dsa/article/arrays/basics', '/dsa/topic/introduction/whyDsa', '/nowhere'):
        a.open('login', path)
        expect(a.page.locator('#email')).to_be_focused()


@test('T04', 'Empty and malformed fields are explained and not sent')
def _(a):
    a.open()
    a.submit()
    expect(a.form).to_contain_text('Enter your email address.')
    expect(a.form).to_contain_text('Enter your password.')
    a.fill(email='nope', password='x')
    a.submit()
    expect(a.form).to_contain_text('Enter a valid email address')
    expect(a.page.locator('#email')).to_have_attribute('aria-invalid', 'true')
    a.page.get_by_role('button', name='Create account').click()
    a.fill(email='a@example.com', displayName='x', password='short')
    a.submit()
    expect(a.form).to_contain_text('Use 2 to 50 characters.')
    expect(a.form).to_contain_text('Use at least 8 characters.')
    assert not a.calls('identitytoolkit')


@test('T05', 'Wrong password gives one clear message, the same as an unknown email')
def _(a):
    email, _uid = new_user('wrong')
    a.open()
    a.fill(email=email, password='not-the-password')
    a.submit()
    text = 'That email and password do not match. Check both and try again.'
    expect(a.notice).to_have_text(text)
    expect(a.page.locator('.Toastify__toast')).to_have_count(0)
    assert 'Firebase' not in a.page.inner_text('body')
    a.fill(email='nobody@example.com')
    a.submit()
    expect(a.notice).to_have_text(text)


@test('T06', 'Login works: email trimmed, password exact, one request, stays on the page')
def _(a):
    email, _uid = new_user('ada')
    a.open('login', '/dsa')
    a.fill(email=f'  {email} ', password=PASSWORD)
    a.page.evaluate("() => { const b = document.querySelector('[data-testid=auth-form] button[type=submit]'); b.click(); b.click(); b.click(); }")
    expect(a.form).to_have_count(0, timeout=15000)  # Emulator sign-in, see App.login.
    assert a.page.url.endswith('/dsa')
    assert len(a.calls('signInWithPassword')) == 1
    a.go('/auth')
    a.page.wait_for_url(URL + '/')
    expect(a.page.get_by_test_id('account')).to_contain_text('ada')
    expect(a.page.get_by_role('heading', level=1)).to_contain_text('Hello, ada')


@test('T07', 'Login never sends verification email; Resend sends exactly one')
def _(a):
    email, _uid = new_user('verify')
    for _i in range(2):
        a.login(email)
        a.page.wait_for_url(URL + '/')
        if _i == 0: a.logout()
    assert not mail('VERIFY_EMAIL', email)
    a.page.get_by_role('button', name='Resend email').click()
    expect(a.page.get_by_text('Verification email sent.')).to_be_visible()
    codes = mail('VERIFY_EMAIL', email)
    assert len(codes) == 1
    a.page.get_by_role('button', name='I have verified').click()
    expect(a.page.get_by_text('still not verified')).to_be_visible()
    urllib.request.urlopen(codes[0]['oobLink']).read()
    a.page.get_by_role('button', name='I have verified').click()
    expect(a.page.get_by_role('region', name='Email verification')).to_have_count(0)


@test('T08', 'Session survives refresh')
def _(a):
    email, _uid = new_user('stay')
    a.login(email)
    a.page.wait_for_url(URL + '/')
    a.page.reload()
    expect(a.page.get_by_test_id('account')).to_contain_text('stay')


@test('T09', 'Logout clears the screen and the session, also for the next student')
def _(a):
    email, _uid = new_user('leave', {'solvedProblems': ['sum-two']})
    a.login(email)
    a.page.wait_for_url(URL + '/')
    expect(a.page.get_by_role('heading', level=1)).to_contain_text('Hello, leave')
    a.logout()
    a.page.wait_for_url('**/logout')
    expect(a.page.get_by_role('heading', level=1)).to_have_text('Until next time.')
    a.page.reload()
    expect(a.page.get_by_role('link', name='Sign in again')).to_be_visible()
    other, _uid = new_user('next')
    a.login(other)
    a.page.wait_for_url(URL + '/')
    expect(a.page.get_by_test_id('account')).to_contain_text('next')
    expect(a.page.get_by_role('heading', level=1)).to_contain_text('Hello, next')
    expect(a.page.get_by_role('heading', level=1)).not_to_contain_text('leave')


@test('T10', 'Create account opens the form: no reload, no request, email kept, password dropped')
def _(a):
    a.open()
    a.fill(email='kept@example.com', password='typed-here')
    a.page.get_by_role('button', name='Create account').click()
    expect(a.page.locator('#displayName')).to_be_visible()
    expect(a.page.locator('#email')).to_have_value('kept@example.com')
    expect(a.page.locator('#password')).to_have_value('')
    expect(a.form).to_have_count(1)
    assert not a.calls('identitytoolkit')


@test('T11', 'Registration makes the account, the profile and one verification email')
def _(a):
    email = f'new-{time.time_ns()}@example.com'
    a.open('register')
    a.fill(email=email, displayName=' Grace ', password=PASSWORD)
    a.submit()
    a.page.wait_for_url(URL + '/')
    expect(a.page.get_by_test_id('account')).to_contain_text('Grace')
    profile = get(f'users/{account(email)["localId"]}')
    assert profile['displayName'] == 'Grace' and profile['email'] == email and profile['solvedProblems'] == [] and profile['createdAt']
    assert len(mail('VERIFY_EMAIL', email)) == 1


@test('T12', 'Registering an existing email explains it and changes nothing')
def _(a):
    before = {'displayName': 'First', 'solvedProblems': ['sum-two']}
    email, uid = new_user('taken', before)
    a.open('register')
    a.fill(email=email, displayName='Second', password='another-password')
    a.submit()
    expect(a.notice).to_contain_text('An account already uses this email.')
    expect(a.form).to_be_visible()
    assert get(f'users/{uid}') == before


@test('T13', 'A sign-up that stopped half way is finished later, and progress is never replaced')
def _(a):
    email, uid = new_user('half')
    assert get(f'users/{uid}') is None
    a.login(email)
    profile = until(lambda: get(f'users/{uid}'))
    assert profile['displayName'] == 'half' and profile['solvedProblems'] == []
    a.logout()
    email, uid = new_user('old', {'displayName': 'Chosen name', 'solvedProblems': ['fall-time'], 'role': 'teacher'})
    a.login(email)
    until(lambda: 'likedProblems' in get(f'users/{uid}'))
    profile = get(f'users/{uid}')
    assert profile['displayName'] == 'Chosen name' and profile['solvedProblems'] == ['fall-time'] and profile['role'] == 'teacher'
    a.logout()
    # The database refuses during sign-up: the account is kept and the student is told the truth.
    set_rules(RULES.replace('return signedIn() && request.auth.uid == uid;', 'return false;'))
    try:
        email = f'late-{time.time_ns()}@example.com'
        a.open('register')
        a.fill(email=email, displayName='Late', password=PASSWORD)
        a.submit()
        expect(a.page.get_by_text('Your profile is not saved yet.')).to_be_visible(timeout=20000)
    finally: set_rules(RULES)
    a.page.reload()
    uid = account(email)['localId']
    assert until(lambda: get(f'users/{uid}'))['displayName'] == 'Late'


@test('T14', 'Forgot password opens its form and leads back to login')
def _(a):
    a.open()
    a.page.get_by_role('button', name='Forgot password?').click()
    expect(a.form).to_contain_text('Reset your password')
    a.page.get_by_role('button', name='Back to log in').click()
    expect(a.form).to_contain_text('Welcome back.')


@test('T15', 'Password reset works to the end and does not reveal who has an account')
def _(a):
    email, _uid = new_user('reset')
    a.open()
    a.fill(email=email)
    a.page.get_by_role('button', name='Forgot password?').click()
    expect(a.page.locator('#email')).to_have_value(email)
    a.submit()
    text = 'If an account uses this email, a reset link is on its way. Check your inbox and spam folder.'
    expect(a.notice).to_have_text(text)
    expect(a.form.locator('button[type=submit]')).to_be_disabled()
    codes = mail('PASSWORD_RESET', email)
    assert len(codes) == 1
    urllib.request.urlopen(codes[0]['oobLink'] + '&newPassword=brand-new-password').read()
    a.open()
    a.fill(email=email, password=PASSWORD)
    a.submit()
    expect(a.notice).to_contain_text('do not match')
    a.fill(password='brand-new-password')
    a.submit()
    a.page.wait_for_url(URL + '/')
    a.logout()
    a.open()
    a.page.get_by_role('button', name='Forgot password?').click()
    a.fill(email='unknown@example.com')
    a.submit()
    expect(a.notice).to_have_text(text)
    # A failure must not look like a sent email.
    a.page.route('**/*sendOobCode*', lambda r: r.abort())
    a.open()
    a.page.get_by_role('button', name='Forgot password?').click()
    a.fill(email=email)
    a.submit()
    expect(a.notice).to_contain_text('could not reach the sign-in service')


@test('T16', 'Moving between the forms never reloads, and each form has its own address')
def _(a):
    a.open()
    a.page.evaluate('window.same = true')
    for name, path in (('Create account', 'register'), ('Log in', 'login'), ('Forgot password?', 'forgot-password'), ('Back to log in', 'login')):
        a.form.locator('button[type=button]', has_text=re.compile(f'^{re.escape(name)}$')).click()
        a.page.wait_for_url(f'{URL}/{path}')
    assert a.page.evaluate('window.same')
    a.page.go_back()
    expect(a.form).to_contain_text('Reset your password')


@test('T17', 'A guest can sign in beside their code: Tab stays in the dialog, and closing it returns focus and scroll')
def _(a):
    email, _uid = new_user('beside')
    a.go('/problems/sum-two')
    opener = a.page.get_by_role('button', name=re.compile('^Like'))
    tab = 'Alt+Tab' if BROWSER == 'webkit' else 'Tab'
    for close in (lambda: a.page.keyboard.press('Escape'), lambda: a.page.get_by_role('button', name='Close', exact=True).click(),
                  lambda: a.page.mouse.click(5, 400)):
        opener.click()
        expect(a.dialog).to_be_visible()
        expect(a.page.locator('#email')).to_be_focused()
        for _i in range(9):
            a.page.keyboard.press(tab)
            assert a.page.evaluate("!!document.activeElement.closest('[role=dialog]')")
        assert a.page.evaluate('getComputedStyle(document.body).overflowY') == 'hidden'
        close()
        expect(a.dialog).to_have_count(0)
        if BROWSER != 'webkit': expect(opener).to_be_focused()  # Safari does not focus a clicked button.
        assert a.page.evaluate('getComputedStyle(document.body).overflowY') != 'hidden'
    opener.click()
    a.fill(email=email, password=PASSWORD)
    a.submit()
    expect(a.dialog).to_have_count(0)
    assert a.page.url == URL + '/problems/sum-two'
    expect(a.page.get_by_test_id('account')).to_be_visible()


@test('T18', '/dsa opens')
def _(a):
    assert a.go('/dsa').status == 200
    expect(a.page.get_by_test_id('topic-card')).to_have_count(3)


@test('T19', 'Old DSA addresses still work')
def _(a):
    for path in ('/dsa/', '/dsa/dsaHome', '/dsa/dsaHome/'):
        status = a.go(path).status
        assert status in (200, 304), status  # Firefox reports 304 when it reuses its copy.
        assert a.page.url == URL + '/dsa', a.page.url
        expect(a.page.get_by_test_id('topic-card').first).to_be_visible()


@test('T20', 'DSA survives refresh and leaving and returning')
def _(a):
    a.go('/dsa')
    for _i in range(2):
        a.page.reload()
        expect(a.page.get_by_test_id('topic-card')).to_have_count(3)
    for _i in range(2):
        a.go('/gravity.html')
        a.page.go_back()
        expect(a.page.get_by_test_id('topic-card')).to_have_count(3)


@test('T21', 'Stored topics are shown, and damaged ones do not break the page')
def _(a):
    a.go('/dsa')
    expect(a.page.get_by_test_id('topic-card').get_by_role('heading', level=3)).to_have_text(['Arrays', 'Untitled', 'Graphs'])
    a.page.get_by_role('button', name='Arrays').click()
    expect(a.page.get_by_role('link', name='Array basics', exact=True)).to_have_attribute('href', '/dsa/article/arrays/basics')
    expect(a.page.get_by_role('link', name=re.compile('Array basics: code'))).to_have_attribute('href', re.compile(r'/04\.Arrays/01%20basics\.cpp$'))
    a.page.get_by_role('button', name='Untitled').click()
    expect(a.page.get_by_text('Only child')).to_be_visible()
    a.page.get_by_label('Search topics').fill('nodes')
    expect(a.page.get_by_test_id('topic-card')).to_have_count(1)
    a.page.get_by_label('Search topics').fill('zzz')
    a.page.get_by_role('button', name='Clear search').click()
    expect(a.page.get_by_test_id('topic-card')).to_have_count(3)


@test('T22', 'An empty roadmap says so, and the offline outline is labelled')
def _(a):
    clear('topics')
    try:
        a.go('/dsa')
        expect(a.page.get_by_test_id('dsa-empty')).to_contain_text('No topics have been published yet')
        expect(a.page.get_by_test_id('topic-card')).to_have_count(0)
        a.page.get_by_role('button', name='Show the offline outline').click()
        expect(a.page.get_by_test_id('outline-label')).to_contain_text('not your live roadmap')
        a.page.get_by_role('button', name='Introduction & Setup').click()
        a.page.get_by_role('link', name=re.compile('Why DSA Matters')).click()
        a.page.wait_for_url('**/dsa/topic/introduction/whyDsa')
    finally: seed_topics()


@test('T23', 'A refused read is explained')
def _(a):
    set_rules(RULES.replace('allow read: if true;', 'allow read: if false;'))
    try:
        a.go('/dsa')
        expect(a.page.get_by_test_id('dsa-failure')).to_contain_text('The server refused this request.')
        expect(a.page.get_by_test_id('dsa-loading')).to_have_count(0)
    finally: set_rules(RULES)


@test('T24', 'A silent server ends in a clear message within 10 s')
def _(a):
    a.page.route(STORE_CALLS, lambda r: None)
    begin = time.time()
    a.go('/dsa')
    expect(a.page.get_by_test_id('dsa-loading')).to_contain_text('Loading your DSA roadmap')
    expect(a.page.get_by_role('heading', name='DSA Mastery')).to_be_visible()
    expect(a.page.get_by_test_id('dsa-failure')).to_contain_text('took too long', timeout=11000)
    assert time.time() - begin < 11
    expect(a.page.get_by_role('link', name='Back to Home')).to_be_visible()


@test('T25', 'Retry recovers without a page refresh')
def _(a):
    a.page.route(STORE_CALLS, lambda r: None)
    a.go('/dsa')
    a.page.evaluate('window.same = true')
    expect(a.page.get_by_test_id('dsa-failure')).to_be_visible(timeout=11000)
    a.page.unroute(STORE_CALLS)
    a.page.get_by_role('button', name='Retry').click()
    expect(a.page.get_by_test_id('topic-card')).to_have_count(3)
    expect(a.page.get_by_test_id('dsa-failure')).to_have_count(0)
    assert a.page.evaluate('window.same')


@test('T26', 'An answer that arrives after the deadline is ignored')
def _(a):
    held = []
    a.page.route(STORE_CALLS, lambda r: held.append(r))
    a.go('/dsa')
    expect(a.page.get_by_test_id('dsa-failure')).to_be_visible(timeout=11000)
    a.page.unroute(STORE_CALLS)
    assert held
    for route in held:
        try: route.continue_()
        except Exception: pass
    a.page.wait_for_timeout(4000)
    expect(a.page.get_by_test_id('dsa-failure')).to_be_visible()
    expect(a.page.get_by_test_id('topic-card')).to_have_count(0)


@test('T27', 'An article opens, survives damaged blocks, and links to its neighbour')
def _(a):
    assert a.go('/dsa/article/arrays/basics').status == 200
    expect(a.page.get_by_role('heading', level=1)).to_have_text('Array basics')
    expect(a.page.get_by_text('An index starts at zero.')).to_be_visible()
    expect(a.page.get_by_text('Damaged level')).to_be_visible()
    assert a.page.locator('article img').count() == 0
    assert a.page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    a.page.get_by_role('link', name=re.compile('^Next')).click()
    expect(a.page.get_by_role('heading', level=1)).to_have_text('Two pointers')
    a.page.get_by_role('link', name='All topics').click()
    a.page.wait_for_url('**/dsa')
    a.go('/dsa/article/arrays/empty')
    expect(a.page.get_by_test_id('article-empty')).to_be_visible()
    a.go('/dsa/article/topic/introduction/whyDsa')
    assert a.page.url.endswith('/dsa/topic/introduction/whyDsa')


@test('T28', 'An unknown article gives a real 404 with a way out')
def _(a):
    assert a.go('/dsa/article/not/there').status == 404
    a.page.get_by_role('main').get_by_role('link', name='DSA roadmap').click()
    a.page.wait_for_url('**/dsa')


@test('T29', 'Gravity Lab opens without login')
def _(a):
    a.go('/learn')
    a.page.get_by_role('navigation', name='Footer').get_by_role('link', name='Gravity Lab').click()
    a.page.wait_for_url('**/gravity.html')
    expect(a.page.get_by_role('heading', level=1).first).to_contain_text('Can a perfect orbit be')


def run_lab(a):
    a.go('/gravity.html')
    a.page.locator('#choices button').nth(2).click()
    a.page.click('#run')
    a.page.wait_for_function('!!data')


@test('T30', 'Lab: predict, run the starter, see the counterexample')
def _(a):
    run_lab(a)
    assert '100%' in a.page.text_content('#difference')


@test('T31', 'Lab progress and code survive refresh; Reset clears them')
def _(a):
    run_lab(a)
    code = 'def gravity(r):\n    return 1 / (r*r)'
    a.page.fill('#code', code)
    a.page.click('#run')
    a.page.wait_for_function('data && data.pass')
    a.page.evaluate('() => { session.transferCorrect = true; refresh() }')
    expect(a.page.locator('#progress')).to_have_text('1 / 3 complete')
    a.page.reload()
    expect(a.page.locator('#progress')).to_have_text('1 / 3 complete')
    expect(a.page.locator('#code')).to_have_value(code)
    expect(a.page.locator('#choices button').nth(2)).to_have_attribute('aria-pressed', 'true')
    a.page.click('#reset')
    expect(a.page.locator('#progress')).to_have_text('0 / 3 complete')
    assert a.page.input_value('#code') != code


@test('T32', 'Lab leads back to PhyCode')
def _(a):
    a.go('/gravity.html')
    a.page.get_by_role('link', name='Back to PhyCode').click()
    a.page.wait_for_url(HOME)


@test('T33', 'A problem opens with its text, editor and cases; next and previous work')
def _(a):
    assert a.go('/problems/sum-two').status == 200
    expect(a.page.get_by_role('heading', level=1)).to_contain_text('Sum of two numbers')
    expect(a.page.locator('.cm-content')).to_contain_text('int main')
    expect(a.page.get_by_text('1 <= a <= 1,000').first).to_be_visible()
    for button, target in (('Next problem', 'fall-time'), ('Next problem', 'sum-two'), ('Previous problem', 'fall-time')):
        a.page.get_by_role('button', name=button).click()
        a.page.wait_for_url(f'**/problems/{target}')


@test('T34', 'An unknown problem gives a real 404')
def _(a):
    assert a.go('/problems/no-such-problem').status == 404
    expect(a.page.get_by_role('heading', level=1)).to_have_text('Lost in orbit.')


def write(a, marker):
    a.page.locator('.cm-content').click()
    a.page.keyboard.press('ControlOrMeta+a')
    a.page.keyboard.insert_text(f'int main() {{ }} //{marker}')


@test('T35', 'Run and Submit work, progress is saved once, votes work without a profile')
def _(a):
    email, uid = new_user('coder')
    Judge0.mode = 'ok'
    Judge0.runs.clear()
    Judge0.polls.clear()
    a.go('/problems/sum-two')
    write(a, 'ok')
    assert not Judge0.runs, 'Opening a problem must not use the paid service'
    a.page.get_by_role('button', name='Run', exact=True).click()
    expect(a.form).to_be_visible()  # Every run costs money, so a guest is asked to sign in.
    assert not Judge0.runs
    a.fill(email=email, password=PASSWORD)
    a.submit()
    expect(a.form).to_have_count(0, timeout=15000)  # Emulator sign-in, see App.login.
    expect(a.page.locator('.cm-content')).to_contain_text('//ok')  # Guest code is kept after login.
    a.page.get_by_role('button', name='Run', exact=True).click()
    expect(a.page.get_by_test_id('run-report')).to_contain_text('Passed')
    assert len(Judge0.runs) == 1
    a.page.evaluate("() => { const b = [...document.querySelectorAll('button')].find(b => b.textContent === 'Submit'); b.click(); b.click(); }")
    expect(a.page.get_by_test_id('run-status')).to_contain_text('2 of 2 cases passed.')
    expect(a.page.get_by_test_id('solved')).to_be_visible()
    assert len(Judge0.runs) == 3, len(Judge0.runs)
    until(lambda: get(f'users/{uid}').get('solvedProblems') == ['sum-two'])
    call('DELETE', f'{STORE}{DOCS}/users/{uid}')
    a.page.get_by_role('button', name=re.compile('^Like')).click()
    expect(a.page.get_by_role('button', name='Like, 4 so far')).to_have_attribute('aria-pressed', 'true')
    a.page.get_by_role('button', name=re.compile('^Dislike')).click()
    expect(a.page.get_by_role('button', name='Dislike, 2 so far')).to_have_attribute('aria-pressed', 'true')
    assert get('problems/sum-two')['likes'] == 3 and get(f'users/{uid}')['dislikedProblems'] == ['sum-two']
    a.page.get_by_role('button', name=re.compile('^Dislike')).click()
    expect(a.page.get_by_role('button', name='Dislike, 1 so far')).to_be_visible()
    write(a, 'mine')
    a.page.reload()
    expect(a.page.locator('.cm-content')).to_contain_text('//mine')


@test('T36', 'Wrong code and a failing runner are told apart, and neither counts as solved')
def _(a):
    email, uid = new_user('fails')
    Judge0.mode = 'ok'
    a.login(email, path='/dsa')
    a.go('/problems/fall-time')
    expect(a.page.get_by_test_id('account')).to_be_visible()
    for marker, text in (('wrong', 'Wrong answer'), ('compile', "expected ';'"), ('crash', 'segmentation fault'), ('slow', 'Time limit exceeded')):
        write(a, marker)
        a.page.get_by_role('button', name='Run', exact=True).click()
        expect(a.page.get_by_test_id('run-report')).to_contain_text(text)
    a.page.get_by_role('button', name='Submit').click()
    expect(a.page.get_by_test_id('run-status')).to_contain_text('0 of 2 cases passed.')
    for mode, text in (('down', 'not available right now'), ('limit', 'is busy')):
        Judge0.mode = mode
        a.page.get_by_role('button', name='Submit').click()
        expect(a.page.get_by_test_id('run-error')).to_contain_text(text)
        expect(a.page.get_by_role('button', name='Submit')).to_be_enabled()
    Judge0.mode = 'ok'
    expect(a.page.get_by_test_id('solved')).to_have_count(0)
    assert not get(f'users/{uid}').get('solvedProblems')
    for body in ({}, {'source_code': 'x', 'language_id': 71}, {'source_code': 'x', 'language_id': 54, 'stdin': {}}):
        assert a.context.request.post(URL + '/api/judge0/submit', data=body).status == 400
    assert a.context.request.get(URL + '/api/judge0/result?token=../../x').status == 400


@test('T37', 'Without Firebase settings every page works or says what is missing')
def _(a):
    a.go('/', BARE)
    a.page.wait_for_url(HOME)
    a.page.get_by_role('link', name='Sign in').click()
    a.fill(email='a@example.com', password='some-password')
    a.submit()
    expect(a.notice).to_contain_text('setup problem on our side')
    a.go('/dsa', BARE)
    expect(a.page.get_by_test_id('dsa-failure')).to_contain_text('Topics are not connected')
    a.page.get_by_role('button', name='Show the offline outline').click()
    expect(a.page.get_by_test_id('topic-card')).to_have_count(22)
    a.go('/problems/sum-two', BARE)
    expect(a.page.get_by_test_id('problem-failure')).to_be_visible()
    a.go('/dsa/article/arrays/basics', BARE)
    expect(a.page.get_by_test_id('article-failure')).to_be_visible()
    reply = a.context.request.post(BARE + '/api/judge0/submit', data={'source_code': 'int main(){}', 'language_id': 54})
    assert reply.status == 503 and 'not set up' in reply.text()
    a.go('/gravity.html', BARE)
    expect(a.page.locator('#run')).to_be_visible()
    assert not [u for m, u in a.requests if 'googleapis' in u], 'An unconfigured app must not call Firebase'


@test('T38', 'Offline is named, and the page recovers by itself')
def _(a):
    a.go('/dsa')
    expect(a.page.get_by_test_id('topic-card')).to_have_count(3)
    a.page.get_by_role('link', name='Graphs').click()
    expect(a.page.get_by_role('heading', level=1)).to_have_text('Graphs')
    a.context.set_offline(True)
    a.page.get_by_role('link', name='All topics').click()
    expect(a.page.get_by_test_id('dsa-failure')).to_contain_text('You are offline')
    a.context.set_offline(False)
    expect(a.page.get_by_test_id('topic-card')).to_have_count(3)


@test('T39', 'Back and Forward show the right pages')
def _(a):
    heading = a.page.get_by_role('heading', level=1)
    a.go('/auth')
    a.page.locator('a[href="/dsa"]:visible').first.click()  # its words changed when the library came
    a.page.wait_for_url('**/dsa')
    a.page.get_by_role('link', name='Graphs').click()
    expect(heading).to_have_text('Graphs')
    a.page.go_back()
    expect(heading).to_have_text('DSA Mastery')
    a.page.go_back()
    expect(heading).to_contain_text('change the universe', timeout=20000)  # The home page rebuilds its 3D Earth after Back.
    a.page.go_forward()
    expect(a.page.get_by_test_id('topic-card')).to_have_count(3, timeout=20000)


@test('T40', 'An unknown address gives a 404 page with working ways out')
def _(a):
    for path in ('/nowhere', '/dsa/nowhere', '/problems/nowhere/deeper'):
        assert a.go(path).status == 404, path
    expect(a.page.get_by_role('heading', level=1)).to_have_text('Lost in orbit.')
    for name in ('Return home', 'DSA roadmap', 'Explore the laboratory'):
        expect(a.page.get_by_role('main').get_by_role('link', name=name)).to_be_visible()


TOUR = ['/auth', '/problems', '/solve/kinetic-energy', '/learn', '/learn/gravitation/inverse-square', '/learn/mechanics/projectiles#experiment', '/learn/fluids/buoyancy#review', '/experiment', '/experiment/displacement', '/experiment/claims/best-angle', '/practice', '/practice/debug', '/review', '/search?q=orbit', '/login', '/register', '/forgot-password', '/logout', '/dsa', '/dsa/article/arrays/basics', '/problems/sum-two', '/dsa/topic/introduction/whyDsa', '/dsa/topic/introduction/setup',
        '/dsa/topic/introduction/problemSolvingApproach', '/dsa/topic/Basic-Syntax-and-fundamentals/inputOutput',
        '/dsa/topic/Basic-Syntax-and-fundamentals/ifElseConditionals', '/gravity.html']


@test('T41', 'A normal tour leaves no console or page errors')
def _(a):
    email, _uid = new_user('tour')
    for path in TOUR:
        a.go(path)
        a.page.wait_for_timeout(700)
    a.login(email)
    a.page.wait_for_url(URL + '/')
    expect(a.page.get_by_role('heading', level=1)).to_contain_text('Hello, tour')
    for path in [p for p in TOUR if p not in ('/auth', '/login', '/register', '/forgot-password')] + ['/profile']:
        a.go(path)
        a.page.wait_for_timeout(700)
    # WebKit reports a database poll that ends because the page closed, and messages from the YouTube player.
    noise = re.compile(r'(firestore.*due to access control checks|youtube\.com)') if BROWSER == 'webkit' else None
    left = [p for p in a.problems if not (noise and noise.search(p))]
    assert not left, left


@test('T42', 'Login works with the keyboard alone')
def _(a):
    email, _uid = new_user('keys')
    tab = 'Alt+Tab' if BROWSER == 'webkit' else 'Tab'
    a.go('/dsa')
    for _i in range(12):
        a.page.keyboard.press(tab)
        if a.page.evaluate('document.activeElement.textContent') == 'Sign in': break
    a.page.keyboard.press('Enter')
    expect(a.page.locator('#email')).to_be_focused()
    a.page.keyboard.type(email)
    a.page.keyboard.press('Tab')
    a.page.keyboard.type(PASSWORD)
    a.page.keyboard.press('Enter')
    expect(a.form).to_have_count(0, timeout=15000)  # Emulator sign-in, see App.login.
    expect(a.page.get_by_test_id('account')).to_be_visible()


@test('T43', 'No page scrolls sideways on five screen sizes, or at 125% and 200% zoom')
def _(a):
    bad = []
    # 1093 and 683 wide are what a 1366 screen gives at 125% and 200% zoom. 1707 is 80%.
    for width, height in ((360, 800), (390, 844), (683, 384), (768, 1024), (1093, 614), (1366, 768), (1707, 960), (1920, 1080)):
        a.page.set_viewport_size({'width': width, 'height': height})
        for path in [*TOUR, '/nowhere']:
            a.go(path)
            a.page.wait_for_timeout(150)
            over = a.page.evaluate('document.documentElement.scrollWidth - innerWidth')
            if over > 0: bad.append((width, path, over))
        a.go('/register')
        button = a.form.locator('button[type=submit]')
        button.scroll_into_view_if_needed()
        box = button.bounding_box()
        if box['x'] < 0 or box['x'] + box['width'] > width or box['y'] + box['height'] > height + 1: bad.append((width, 'register form', box))
    assert not bad, bad


@test('T44', 'Reduced motion stops the animations')
def _(a):
    b = App(a.context.browser, reduced_motion='reduce')
    try:
        b.page.add_init_script("window.frames_ = 0; const r = window.requestAnimationFrame; window.requestAnimationFrame = f => { window.frames_++; return r.call(window, f) }")
        b.go('/')
        # The scenes draw their first pictures, then rest until something changes.
        b.page.wait_for_timeout(7000)
        before = b.page.evaluate('window.frames_')
        b.page.wait_for_timeout(1500)
        moved = b.page.evaluate('window.frames_') - before
        assert moved < 10, moved
        expect(b.page.get_by_role('heading', level=1)).to_contain_text('change the universe')
    finally: b.context.close()


@test('T45', 'Production build serves every route with the right status')
def _(a):
    assert MODE == 'start', 'SKIP: needs MODE=start'
    for path, status in [(p, 200) for p in ['/', *TOUR]] + [('/nowhere', 404), ('/problems/nope', 404), ('/api/hello', 404)]:
        assert a.context.request.get(URL + path).status == status, path



@test('T46', 'The database rules keep each student apart and refuse invented votes')
def _(a):
    base = {'likedProblems': [], 'dislikedProblems': [], 'solvedProblems': ['fall-time'], 'starredProblems': []}
    mail_a, ann = new_user('ann'); mail_b, ben = new_user('ben')
    for uid, email in ((ann, mail_a), (ben, mail_b)): put(f'users/{uid}', {**base, 'uid': uid, 'email': email, 'displayName': 'Test', 'role': 'student'})
    put('problems/vote-test', {'title': 'Vote', 'likes': 3, 'dislikes': 1})
    put('private/notes', {'text': 'closed'})
    ta, tb = token_for(mail_a, PASSWORD), token_for(mail_b, PASSWORD)
    name = DOCS.removeprefix('/v1/')
    def write(path, data, mask=None):
        item = {'update': {'name': f'{name}/{path}', 'fields': {k: encode(v) for k, v in data.items()}}}
        if mask is not False: item['updateMask'] = {'fieldPaths': mask or list(data)}
        return item
    def commit(token, *writes): return as_student('POST', f'{DOCS}:commit', {'writes': list(writes)}, token)
    def vote(likes, liked, dislikes=1): return (write(f'users/{ann}', {'uid': ann, 'likedProblems': liked}), write('problems/vote-test', {'likes': likes, 'dislikes': dislikes}))
    try:
        # What a student needs
        assert as_student('GET', f'{DOCS}/users/{ann}', token=ta) == 200
        assert commit(ta, write(f'users/{ann}', {'uid': ann, 'starredProblems': ['sum-two']})) == 200
        assert as_student('GET', f'{DOCS}/problems/vote-test') == 200 and as_student('GET', f'{DOCS}/topics') == 200
        assert commit(ta, *vote(4, ['vote-test'])) == 200
        refused = {
            'guest reads a profile': as_student('GET', f'{DOCS}/users/{ann}'),
            'another student reads it': as_student('GET', f'{DOCS}/users/{ann}', token=tb),
            'listing every student': as_student('GET', f'{DOCS}/users', token=tb),
            'searching students': as_student('POST', f'{DOCS}:runQuery', {'structuredQuery': {'from': [{'collectionId': 'users'}], 'limit': 1}}, tb),
            'changing another profile': commit(tb, write(f'users/{ann}', {'uid': ann, 'solvedProblems': []})),
            'deleting another profile': as_student('DELETE', f'{DOCS}/users/{ann}', token=tb),
            'deleting your own profile': as_student('DELETE', f'{DOCS}/users/{ann}', token=ta),
            'creating a profile for someone else': commit(tb, write('users/someone', {**base, 'uid': 'someone'}, False)),
            'taking another id': commit(ta, write(f'users/{ann}', {'uid': ben})),
            'claiming another email': commit(ta, write(f'users/{ann}', {'email': mail_b})),
            'giving yourself a role': commit(ta, write(f'users/{ann}', {'role': 'teacher'})),
            'a biography of 301 letters': commit(ta, write(f'users/{ann}', {'bio': 'x' * 301})),
            'replacing a list with text': commit(ta, write(f'users/{ann}', {'solvedProblems': 'all'})),
            'adding 100 likes': commit(ta, write('problems/vote-test', {'likes': 104})),
            'liking without saving the vote': commit(tb, write('problems/vote-test', {'likes': 5})),
            'liking the same problem again': commit(ta, *vote(5, ['vote-test'])),
            'a guest vote': commit(None, write('problems/vote-test', {'likes': 5})),
            'removing the likes of others': commit(ta, *vote(0, [])),
            'editing a problem': commit(ta, write('problems/vote-test', {'title': 'Changed'})),
            'creating a problem': commit(ta, write('problems/new', {'title': 'New', 'likes': 0}, False)),
            'editing a lesson': commit(ta, write('topics/arrays', {'title': 'Changed'})),
            'reading anything else': as_student('GET', f'{DOCS}/private/notes', token=ta),
            'writing anything else': commit(ta, write('private/mine', {'text': 'x'}, False)),
        }
        assert all(code in (401, 403) for code in refused.values()), {k: v for k, v in refused.items() if v not in (401, 403)}
        assert commit(ta, *vote(3, [])) == 200
        profile = get(f'users/{ann}')
        assert profile['solvedProblems'] == ['fall-time'] and profile['role'] == 'student' and get('problems/vote-test')['likes'] == 3
    finally:
        call('DELETE', f'{STORE}{DOCS}/problems/vote-test'); clear('private')


@test('T47', 'Paid code runs need an account, and neither a false address nor another site avoids the limit')
def _(a):
    start = len(Judge0.runs)
    run = lambda code, **headers: a.context.request.post(URL + '/api/judge0/submit', headers=headers, data={'source_code': code, 'language_id': 54})
    assert run('int main(){}').status == 401 and run('int main(){}', Authorization='Bearer a.b.c').status == 401
    assert run('int main(){}', Origin='https://evil.example').status == 403 and len(Judge0.runs) == start
    email, _uid = new_user('runner')
    who = {'Authorization': f'Bearer {token_of(email)}'}
    replies = [run(f'int main(){{}} //{i}', **who, **{'X-Forwarded-For': f'10.0.0.{i}', 'X-Real-IP': f'10.0.1.{i}'}) for i in range(8)]
    assert [r.status for r in replies[:6]] == [200] * 6 and [r.status for r in replies[6:]] == [429] * 2, [r.status for r in replies]
    assert 0 < int(replies[-1].headers['retry-after']) <= 60 and len(Judge0.runs) - start == 6
    # The test cases of one Submit count as one run. A refused run does not become free when it is sent again.
    assert run('int main(){} //5', **who).status == 200 and run('int main(){} //7', **who).status == 429
    token = f'token-{len(Judge0.runs):08d}'
    codes = [a.context.request.get(f'{URL}/api/judge0/result?token={token}', headers={'X-Forwarded-For': f'10.0.0.{i}'}).status for i in range(245)]
    assert codes[0] == 200 and codes[-5:] == [429] * 5, codes[-10:]


@test('T48', 'A student can change their own name, and a failed save is not called saved')
def _(a):
    a.go('/profile')
    a.page.wait_for_url('**/login?next=%2Fprofile')
    email, uid = new_user('before', {'displayName': 'Before', 'solvedProblems': ['sum-two'], 'starredProblems': ['fall-time']})
    a.fill(email=email, password=PASSWORD)
    a.submit()
    a.page.wait_for_url('**/profile')
    expect(a.page.locator('#displayName')).to_have_value('Before')
    expect(a.page.get_by_test_id('solved-list').get_by_role('link')).to_have_text('Sum of two numbers')
    expect(a.page.get_by_test_id('starred-list').get_by_role('link')).to_have_count(1)
    save = a.page.get_by_role('button', name='Save changes')
    expect(save).to_be_disabled()
    a.fill(displayName='x')
    save.click()
    expect(a.page.get_by_text('Use 2 to 50 characters.')).to_be_visible()
    a.fill(displayName='  After Name ')
    save.click()
    expect(a.page.get_by_text('Your name is saved.')).to_be_visible()
    expect(a.page.get_by_test_id('account')).to_contain_text('After Name')
    profile = get(f'users/{uid}')
    assert profile['displayName'] == 'After Name' and profile['solvedProblems'] == ['sum-two'] and profile['email'] == email
    a.page.reload()
    expect(a.page.get_by_role('heading', level=1)).to_have_text('After Name')
    set_rules(RULES.replace('allow update: if mine()', 'allow update: if false && mine()'))
    try:
        a.fill(displayName='Not stored')
        save.click()
        expect(a.page.get_by_text('We could not save your name.')).to_be_visible(timeout=20000)
        assert get(f'users/{uid}')['displayName'] == 'After Name'
    finally: set_rules(RULES)
    a.page.fill('#bio', 'I like orbits.')
    a.page.get_by_text('Gravity and orbits', exact=True).click()
    a.page.get_by_role('button', name='Save notes').click()
    expect(a.page.get_by_text('Your notes are saved.')).to_be_visible()
    profile = get(f'users/{uid}')
    assert profile['bio'] == 'I like orbits.' and profile['interests'] == ['Gravity and orbits'] and profile['solvedProblems'] == ['sum-two']
    a.page.reload()
    expect(a.page.locator('#bio')).to_have_value('I like orbits.')
    expect(a.page.get_by_role('checkbox', name='Gravity and orbits')).to_be_checked()
    a.page.get_by_role('button', name='Send password link').click()
    expect(a.page.get_by_text('We sent a link to your email.')).to_be_visible()
    assert len(mail('PASSWORD_RESET', email)) == 1


@test('T49', 'After sign-in only an address on this site is followed')
def _(a):
    email, _uid = new_user('safe')
    for value, target in (('//example.com', '/'), ('https://example.com', '/'), ('/%5Cexample.com', '/'), ('/%09/example.com', '/'), ('/login', '/'), ('/dsa', '/dsa')):
        a.go(f'/login?next={value}')
        a.fill(email=email, password=PASSWORD)
        a.submit()
        a.page.wait_for_url(URL + target)
        a.go('/logout')
        a.logout()


@test('T50', 'Opening the log out address asks first')
def _(a):
    email, _uid = new_user('asks')
    a.login(email)
    a.page.wait_for_url(URL + '/')
    a.go('/logout')
    expect(a.page.get_by_role('heading', level=1)).to_have_text('Log out of PhyCode?')
    a.page.get_by_role('link', name='Stay logged in').click()
    expect(a.page.get_by_test_id('account')).to_contain_text('asks')


@test('T51', 'The opening flower shows its rule, follows the slider, and stands still for reduced motion')
def _(a):
    a.go('/experiment/nature')
    a.page.get_by_role('button', name='See the mathematics in the flower').click()
    rule = a.page.get_by_test_id('seed-rule')
    expect(rule).to_contain_text('137.507764°')
    expect(rule).to_contain_text('spread remarkably evenly')
    seeds = "document.querySelector('[data-testid=seed-math]').innerHTML.split('h0').length - 1"
    a.page.wait_for_function(f'{seeds} === 420')
    a.page.locator('#seed-angle').press('ArrowRight')
    expect(rule).to_contain_text('137.6°')
    expect(rule).to_contain_text('gaps between them')
    a.page.locator('#seed-angle').press('ArrowLeft')
    expect(rule).to_contain_text('n × 137.5°')  # the rounded angle is its own value
    expect(rule).to_contain_text('spread remarkably evenly')
    a.page.get_by_role('button', name='Hide the mathematics').click()
    expect(a.page.locator('#seed-angle')).to_have_count(0)
    b = App(a.context.browser, reduced_motion='reduce')
    try:
        b.go('/experiment/nature')
        b.page.get_by_role('button', name='See the mathematics in the flower').click()
        b.page.wait_for_function(f'{seeds} === 420', timeout=1500)  # at once, not after the 1.8 s growth
    finally: b.context.close()


@test('T52', 'Every page font and picture loads from this site')
def _(a):
    failed = []
    a.page.on('response', lambda r: failed.append((r.status, r.url)) if r.status >= 400 else None)
    for path in ('/auth', '/login', '/dsa', '/gravity.html'):
        a.go(path)
        # The lab is one file with its own short font names.
        fonts = ['400 40px Italiana', '16px DM', '16px Plex'] if path == '/gravity.html' else ['400 40px "Italiana"', '16px "DM Sans"', '16px "IBM Plex Mono"']
        assert a.page.evaluate('async (fonts) => (await Promise.all(fonts.map((f) => document.fonts.load(f)))).every((found) => found.length > 0)', fonts), path
        assert a.page.evaluate("async () => { const all = [...document.images].filter((i) => i.offsetParent); for (const i of all) { i.loading = 'eager'; await i.decode() } return all.every((i) => i.naturalWidth > 0) }"), path
    assert not failed, failed
    assert not [u for m, u in a.requests if 'fonts.g' in u]


@test('T53', 'Names from 2 to 50 characters fit, and no line ends with a lonely letter')
def _(a):
    email, uid = new_user('names')
    a.login(email)
    names = ('Al', 'Ann B', 'orbitlearner_2026_x3', 'bushravisionary123', 'Wolfeschlegelsteinhausenbergerdorff', 'W' * 50, 'a' * 49 + '3',
             'María-José Fernández de la Cruz y Mendoza', 'Александра Константинопольская', '宇宙物理学を学ぶ学生の名前', 'محمد عبد الرحمن الخوارزمي', 'Nguyễn Thị Minh Khai 3')
    bad = []
    for name in names:
        put(f'users/{uid}', {'uid': uid, 'email': email, 'displayName': name, 'solvedProblems': []})
        a.page.reload()
        heading = a.page.locator('h1 em')
        expect(heading).to_have_text(name.replace(' B', '\u00a0B').replace(' 3', '\u00a03'), use_inner_text=False, timeout=20000)  # The emulator's first read after a reload can take seconds.
        for width in (320, 390, 768, 1366, 1920):
            a.page.set_viewport_size({'width': width, 'height': 800})
            lines, over = heading.evaluate("""(box) => {
              const tops = [], walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let right = 0
              while (walk.nextNode()) for (let i = 0; i < walk.currentNode.length; i++) {
                const range = document.createRange(); range.setStart(walk.currentNode, i); range.setEnd(walk.currentNode, i + 1)
                const at = range.getBoundingClientRect(); if (!at.width) continue
                right = Math.max(right, at.right); const line = tops.find((t) => Math.abs(t.top - at.top) < at.height / 2)
                line ? line.n++ : tops.push({ top: at.top, n: 1 })
              }
              return [tops.map((t) => t.n), Math.max(right - box.getBoundingClientRect().right, document.documentElement.scrollWidth - innerWidth)] }""")
            if over > 1 or (len(lines) > 1 and min(lines) < 3): bad.append((name, width, lines, over))
    assert not bad, bad


@test('T54', 'The account menu works by keyboard and leads to each part of the profile')
def _(a):
    email, _uid = new_user('menu')
    a.login(email)
    button = a.page.get_by_test_id('account')
    button.focus()
    a.page.keyboard.press('Enter')
    expect(button).to_have_attribute('aria-expanded', 'true')
    for name, target in (('Profile', '/profile'), ('Edit profile', '/profile#details'), ('Learning progress', '/profile#progress'), ('Settings', '/profile#security')):
        expect(a.page.locator('#account-menu').get_by_role('link', name=name, exact=True)).to_have_attribute('href', target)
    a.page.keyboard.press('Escape')
    expect(a.page.locator('#account-menu')).to_have_count(0)
    expect(button).to_be_focused()
    button.click()
    a.page.mouse.click(4, 500)  # the empty margin: the middle of the page holds links
    expect(a.page.locator('#account-menu')).to_have_count(0)
    button.click()
    a.page.locator('#account-menu').get_by_role('link', name='Settings').click()
    a.page.wait_for_url('**/profile#security')
    expect(a.page.locator('#account-menu')).to_have_count(0)
    expect(a.page.locator('#security')).to_be_in_viewport()


@test('T55', 'The signed-in home is an observatory: a real launch to play with, one main action, real progress only, and the problem list on Missions')
def _(a):
    email, uid = new_user('journal')
    a.login(email)
    a.page.wait_for_timeout(1500)
    home = a.page.get_by_test_id('observatory')
    expect(home).to_contain_text('Can your code escape Earth?')
    expect(a.page.get_by_test_id('observatory-main')).to_contain_text('Start the mission')
    assert home.locator('.bg-action').count() == 1  # one dominant action
    expect(a.page.get_by_test_id('resume')).to_have_count(0)  # nothing done yet, so nothing to resume
    expect(a.page.get_by_test_id('mystery')).to_have_attribute('href', '/mystery')
    # The investigation uses the real escape physics: 8 km/s falls back, 11.3 km/s escapes, and each launch narrows the range.
    a.page.get_by_test_id('observatory-main').click()
    outcome = a.page.get_by_test_id('observatory-outcome')
    launch = a.page.get_by_test_id('observatory-launch')
    for speed, text, left in (('8', '8.0 km/s falls back', '8.0 to 20.0'), ('11.3', '11.3 km/s escapes', '8.0 to 11.3'), ('6', 'nothing new', '8.0 to 11.3')):
        expect(launch).to_be_enabled(timeout=60000)
        a.page.get_by_test_id('observatory-speed').fill(speed)
        launch.click()
        expect(outcome).to_contain_text(text, timeout=30000)
        expect(a.page.get_by_test_id('hunt-range')).to_contain_text(left)
    expect(a.page.get_by_test_id('hunt-left')).to_contain_text('5 launches left')
    a.page.evaluate("(uid) => localStorage.setItem(`phycode-mission-v1:escape-from-earth:${uid}`, JSON.stringify({ stage: 4, done: [1, 2, 3], launches: [{ v: 9, degrees: 45, outcome: 'falls' }] }))", uid)
    a.page.reload()
    expect(a.page.get_by_test_id('observatory-main')).to_contain_text('Continue the mission')
    expect(a.page.get_by_test_id('observatory-mission')).to_contain_text('Continue Escape from Earth')
    expect(a.page.get_by_test_id('resume')).to_contain_text('Step 4 of 6: Implement')
    put(f'users/{uid}', {'uid': uid, 'email': email, 'displayName': 'journal', 'solvedProblems': ['sum-two'], 'starredProblems': ['fall-time']})
    a.go('/practice')
    rows = a.page.locator('tbody tr')
    expect(rows).to_have_count(2)
    a.page.get_by_label('Search problems').fill('fall')
    expect(rows).to_have_count(1)
    assert not a.problems, a.problems

@test('T56', 'The orbit picture shows numbers that obey gravity')
def _(a):
    a.go('/experiment/nature')
    stage = a.page.get_by_test_id('orbit-stage')
    stage.scroll_into_view_if_needed()
    stage.get_by_role('button', name='Pause').click()
    gm, slider = 37931206, stage.get_by_role('slider')
    read = lambda: [float(x.replace(',', '').split()[0]) for x in stage.locator('dd').all_inner_texts()]
    for speed, words in (('15.6', 'gives a circle'), ('17.1', 'climbs to'), ('15.1', 'falls to')):
        slider.fill(speed)
        expect(stage.get_by_test_id('orbit-story')).to_contain_text(words)
        start, v, _hours = read()
        assert abs(v - float(speed)) < .06 and abs(start - 155900) <= 100, (start, v)
        axis = 1 / (2 / start - float(speed) ** 2 / gm)
        stage.get_by_role('button', name='Play').click()
        a.page.wait_for_timeout(2500)
        stage.get_by_role('button', name='Pause').click()
        r, v, hours = read()
        assert abs(v - (gm * (2 / r - 1 / axis)) ** .5) < .08, (speed, r, v)  # energy is kept along the path
        assert abs(hours - 2 * 3.14159265 * (axis ** 3 / gm) ** .5 / 3600) < .1, (speed, hours)  # Kepler's third law
        if speed == '17.1': assert r > start + 1000
        if speed == '15.1': assert r < start - 100
    b = App(a.context.browser, reduced_motion='reduce')
    try:
        b.go('/experiment/nature')
        still = b.page.get_by_test_id('orbit-stage')
        still.scroll_into_view_if_needed()
        before = still.locator('dd').all_inner_texts()
        b.page.wait_for_timeout(700)
        assert still.locator('dd').all_inner_texts() == before
        expect(still.get_by_role('button', name='Play')).to_be_visible()
    finally: b.context.close()


def write_code(a, text):
    box = a.page.locator('.cm-content')
    box.click()
    a.page.keyboard.press('Control+A')
    a.page.keyboard.press('Delete')
    # fill() keeps the editor from adding its own indentation.
    box.fill(text)


def answer(a, right=True, within=None):
    """Answer the question on screen. The right option is not marked in the page, so the bank is read."""
    card = (within or a.page).get_by_test_id('question').last
    text = card.locator('p').nth(1).inner_text()
    question = next(q for q in BANK if q['text'] == text)
    pick = question['right'] if right else (question['right'] + 1) % len(question['options'])
    card.get_by_role('button', name=question['options'][pick], exact=True).click()
    expect(card).to_contain_text('Right. ' if right else 'Not yet. ')
    return card


def stored(a, owner='guest'):
    return a.page.evaluate("(o) => JSON.parse(localStorage.getItem('phycode-learn-v1:' + o))", owner)


def make_mistake(a):
    a.go('/practice/debug?model=gravity')
    a.page.get_by_role('button', name='I have no code').click()
    a.page.get_by_role('button', name='Test my code').click()
    expect(a.page.get_by_test_id('diagnosis')).to_be_visible()


@test('T57', 'Journey: confused about gravity, wrong code, own repair, a card, and a new question alone')
def _(a):
    a.go('/auth')
    a.page.get_by_test_id('intents').get_by_role('link', name=re.compile('My code gives the wrong result')).click()
    a.page.wait_for_url('**/practice/debug')
    write_code(a, 'def gravity(r):\n    return 1 / r*r')
    a.page.get_by_role('button', name='Test my code').click()
    expect(a.page.get_by_test_id('reads')).to_have_text('(1 / r) * r')
    proof = a.page.get_by_test_id('counterexample')
    for part in ('r = 4', '0.0625', '1500%', '1 / 4 = 0.25', '0.25 * 4 = 1'): expect(proof).to_contain_text(part)
    expect(a.page.get_by_test_id('compare').locator('svg')).to_have_count(2)
    repair = a.page.get_by_test_id('repair')
    assert '**' not in repair.inner_text()  # the answer is not given away
    repair.get_by_role('button', name=re.compile('hint')).click()
    expect(repair.get_by_role('listitem')).to_have_count(1)
    write_code(a, 'def gravity(r):\n    return 1 / (r * r)')
    a.page.get_by_role('button', name='Test my code').click()
    expect(a.page.get_by_test_id('agrees')).to_contain_text('You repaired it.')
    a.page.get_by_role('button', name='Save this card').click()
    expect(a.page.get_by_test_id('card-draft')).to_contain_text('is saved')
    answer(a)
    kept = stored(a)
    mistake = kept['mistakes'][0]
    assert mistake['repaired'] and mistake['alone'] == 'right' and mistake['hints'] == 1 and len(kept['cards']) == 1, kept
    a.page.get_by_role('navigation', name='Main').get_by_role('link', name='Journal').click()
    expect(a.page.get_by_text('1 card is due today')).to_be_visible()
    expect(a.page.get_by_text('No open mistakes.')).to_be_visible()


@test('T58', 'Journey: a whole chapter, with a wrong prediction that the experiment corrects')
def _(a):
    key = 'gravitation/inverse-square'
    a.go('/auth')
    a.page.get_by_test_id('intents').get_by_role('link', name=re.compile('learn a concept', re.I)).click()
    a.page.get_by_role('link', name='Start this chapter').first.click()
    a.page.wait_for_url(f'**/learn/{key}')
    go = lambda name: a.page.get_by_role('link', name=name, exact=True).click()
    go('Make a prediction')
    a.page.get_by_role('button', name='A half', exact=True).click()
    go('Test my prediction')
    slider = a.page.locator('#slide-r')
    for value, seen in (('1', '1'), ('2', '0.25'), ('4', '0.0625')):
        slider.fill(value)
        expect(a.page.get_by_test_id('value')).to_have_text(seen)
    expect(a.page.get_by_text('You predicted “A half”. The experiment says “A quarter”.')).to_be_visible()
    go('Write it in Python')
    a.page.get_by_role('button', name='Test my code').click()
    expect(a.page.get_by_test_id('diagnosis')).to_be_visible()
    write_code(a, 'def gravity(r):\n    return 1 / r**2')
    a.page.get_by_role('button', name='Test my code').click()
    expect(a.page.get_by_test_id('agrees')).to_be_visible()
    go('Check an AI answer')
    a.page.get_by_role('button', name='It is true', exact=True).click()
    a.page.locator('#claim-r').fill('2')
    a.page.get_by_role('button', name='Run my experiment').click()
    expect(a.page.get_by_test_id('trials')).to_contain_text('Differs')
    a.page.get_by_role('button', name='It does not always hold').click()
    a.page.get_by_role('button', name=re.compile('^It falls with the square')).click()
    answer(a)
    go('Show what I know')
    cards = a.page.get_by_test_id('question')
    expect(cards).to_have_count(3)
    for i in range(3):
        text = cards.nth(i).locator('p').nth(1).inner_text()
        q = next(q for q in BANK if q['text'] == text)
        cards.nth(i).get_by_role('button', name=q['options'][q['right']], exact=True).click()
    expect(a.page.get_by_text('3 of 3 right')).to_be_visible()
    a.page.get_by_role('button', name='Add these 3 cards').click()
    assert sorted(stored(a)['steps'][key]) == sorted(['learn', 'predict', 'experiment', 'code', 'verify', 'review']), stored(a)['steps']
    a.page.reload()
    expect(a.page.get_by_role('heading', name='Review', level=2)).to_be_visible()
    expect(a.page.get_by_text('These cards are in your revision')).to_be_visible()


@test('T59', 'Journey: an equation from a book is recognised, and an unknown one is refused')
def _(a):
    a.go('/experiment')
    field = a.page.get_by_label('Your equation')
    field.fill('E = mc^2')
    a.page.get_by_role('button', name='Explain it').click()
    expect(a.page.get_by_role('main').get_by_role('status').first).not_to_be_empty()
    assert a.page.url.endswith('/experiment')
    field.fill('s = ut + ½at²')
    a.page.get_by_role('button', name='Explain it').click()
    a.page.wait_for_url('**/experiment/displacement')
    # The 3D world comes first. The graph gives its answer away, so it is opened on purpose.
    a.page.get_by_role('button', name='Show the equation and its graph').click()
    for name, value in (('u', '0'), ('a', '2'), ('t', '3')): a.page.locator(f'#slide-{name}').fill(value)
    expect(a.page.get_by_test_id('value')).to_have_text('9')
    a.page.locator('#slide-t').fill('6')
    expect(a.page.get_by_test_id('value')).to_have_text('36')
    # The world above uses the same numbers. It left the challenge, because the time is fixed there.
    expect(a.page.get_by_test_id('lab')).to_have_attribute('data-mode', 'lab')
    expect(a.page.get_by_test_id('lab-value')).to_have_text('= 36')
    a.page.get_by_role('link', name='Write it in Python').click()
    a.page.wait_for_url('**/practice/debug?model=displacement')
    write_code(a, 'def displacement(u, a, t):\n    s = u * t\n    return s + a * t**2 / 2')
    a.page.get_by_role('button', name='Test my code').click()
    expect(a.page.get_by_test_id('agrees')).to_contain_text('No difference found.')


@test('T60', 'Journey: a true AI claim needs evidence, and a false one needs one counterexample')
def _(a):
    a.go('/experiment/claims/double-speed')
    a.page.get_by_role('button', name='I cannot tell yet').click()
    run = a.page.get_by_role('button', name='Run my experiment')
    for _i in range(4): run.click()  # the same test four times is one piece of evidence
    expect(a.page.get_by_role('button', name='The claim holds')).to_have_count(0)
    for value in ('2', '19'):
        a.page.locator('#claim-v').fill(value)
        run.click()
    a.page.get_by_role('button', name='It does not always hold').click()
    expect(a.page.get_by_role('status').filter(has_text='Not this one.')).to_contain_text('You said: “It does not always hold”.')
    a.page.get_by_role('button', name='The claim holds').click()
    a.page.get_by_role('button', name='Energy follows the square of the speed').click()
    answer(a, right=False)
    assert stored(a)['claims']['double-speed']['right'] is False
    a.go('/experiment/claims/heavy-sinks')
    a.page.get_by_role('button', name='It is true', exact=True).click()
    a.page.locator('#claim-V').fill('1')
    run.click()
    expect(a.page.get_by_test_id('trials')).to_contain_text('It floats, 60% under water')


@test('T61', 'Journey: revising for an exam, with dates that survive a refresh')
def _(a):
    make_mistake(a)
    a.go('/review')
    a.page.get_by_text('Make a card', exact=True).click()
    a.page.get_by_role('button', name='Save this card').click()
    a.page.get_by_role('button', name='Start my 5-minute session').click()
    session = a.page.get_by_test_id('session')
    expect(session).to_contain_text('1 of ')
    session.get_by_role('button', name='Show the answer').click()
    session.get_by_role('button', name=re.compile('^Good')).click()
    total = int(session.get_by_role('status').first.inner_text().split(' of ')[1])
    for i in range(total - 1):
        answer(a, right=i != 1)
        session.get_by_role('button', name=re.compile('next one|my result')).click()
    expect(a.page.get_by_text('Session finished')).to_be_visible()
    expect(a.page.get_by_text(f'{total - 2} of {total - 1} questions right.')).to_be_visible()
    a.page.reload()
    expect(a.page.get_by_text('No cards are due today')).to_be_visible()
    kept = stored(a)
    assert kept['cards'][0]['interval'] == 1 and kept['cards'][0]['reps'] == 1 and len(kept['answers']) == total - 1, kept['cards']
    # Two weeks later the card has been due for days.
    a.page.evaluate("() => { const k = 'phycode-learn-v1:guest', d = JSON.parse(localStorage.getItem(k)); d.cards[0].due = '2020-01-01'; localStorage.setItem(k, JSON.stringify(d)) }")
    a.page.reload()
    expect(a.page.get_by_text('1 card is due today')).to_be_visible()
    a.page.get_by_role('button', name='Delete my learning history').click()
    a.page.get_by_role('button', name='Delete everything', exact=True).click()
    expect(a.page.get_by_text('Nothing here yet.').first).to_be_visible()


@test('T62', 'Learning work stays with its student, and guest work moves only when they agree')
def _(a):
    make_mistake(a)
    email, uid = new_user('learner')
    a.login(email)
    a.page.wait_for_url(URL + '/')
    a.go('/review')
    expect(a.page.get_by_test_id('mistake')).to_have_count(0)
    a.page.get_by_role('button', name=re.compile('^Yes, add it')).click()
    expect(a.page.get_by_test_id('mistake')).to_have_count(1)
    assert stored(a)['mistakes'] == []
    a.page.reload()
    kept = a.page.get_by_test_id('mistake')
    expect(kept).to_contain_text('Python divided before you wanted it to')
    expect(kept).to_contain_text('1 / r*r')
    a.logout()
    other, _o = new_user('someone')
    a.login(other)
    a.page.wait_for_url(URL + '/')
    a.go('/review')
    expect(a.page.get_by_text('Nothing here yet.').first).to_be_visible()
    expect(a.page.get_by_role('button', name=re.compile('^Yes, add it'))).to_have_count(0)


@test('T63', 'Code that loops, imports or opens the page is stopped, and the page keeps working')
def _(a):
    a.go('/practice/debug?model=gravity')
    run = a.page.get_by_role('button', name='Test my code')
    for line in ('while True: pass', 'import os', 'import js', 'open("x")', 'eval("1")', 'return gravity(r)'):
        write_code(a, f'def gravity(r):\n    {line}\n    return 1 / r**2')
        run.click()
        expect(a.page.get_by_test_id('diagnosis')).to_be_visible(timeout=15000)
        expect(a.page.get_by_test_id('agrees')).to_have_count(0)
    write_code(a, 'def gravity(r):\n    return r**-2')
    run.click()
    expect(a.page.get_by_test_id('agrees')).to_be_visible(timeout=15000)


@test('T64', "Search answers the questions students really type, and says so when it has no checked answer")
def _(a):
    a.go('/learn')
    a.page.get_by_role('searchbox').first.fill('Why do objects float?')
    a.page.keyboard.press('Enter')
    a.page.wait_for_url('**/search?q=*')
    for question, target in (('Why do objects float?', '/learn/fluids/buoyancy'), ('How does gravity change with distance?', '/learn/gravitation/inverse-square'), ('What is acceleration?', '/experiment/displacement'),
                             ('Why does my orbit collapse?', '/gravity.html'), ('How do I calculate kinetic energy?', '/experiment/kinetic-energy'), ('Why is my Python formula incorrect?', '/practice/debug')):
        a.go('/search?q=' + question.replace(' ', '%20').replace('?', '%3F'))
        expect(a.page.get_by_role('searchbox').first).to_have_value(question)
        links = a.page.locator('main a[href]')
        hrefs = [links.nth(i).get_attribute('href') for i in range(links.count())]
        assert any(h and h.split('#')[0] == target for h in hrefs), (question, hrefs[:12])
    a.go('/search?q=zebra%20crossing')
    expect(a.page.get_by_test_id('search-none')).to_contain_text('no checked answer')
    assert not a.problems, a.problems


@test('T121', 'Why does it rain: the home search gives a short answer with sources, the cloud reacts to humidity and drop size, and the rainiest week is solved in Python')
def _(a):
    a.go('/')
    a.page.get_by_test_id('search-input').first.fill('why it rains?')
    a.page.keyboard.press('Enter')
    answer = a.page.get_by_test_id('search-answer')
    expect(answer).to_contain_text('condenses')
    expect(answer).to_contain_text('U.S. Geological Survey')
    for q in ('বৃষ্টি কেন হয়?', 'brishti keno hoy'):
        a.go('/search?q=' + q)
        expect(a.page.get_by_test_id('search-answer')).to_contain_text('Why does it rain?')
    a.page.get_by_test_id('search-open').click()
    a.page.wait_for_url('**/why/rain')
    expect(a.page.get_by_test_id('why-sources')).to_contain_text('Water Science School')
    expect(a.page.get_by_test_id('why-bengali')).to_contain_text('not yet checked')
    say = a.page.get_by_test_id('rain-say')
    expect(say).to_contain_text('Dew point 16.7 °C')
    expect(say).to_contain_text('1040 m')
    a.page.get_by_test_id('rain-rh').fill('90')
    expect(say).to_contain_text('Dew point 23.2 °C')
    a.page.get_by_test_id('rain-drop').fill('2')
    expect(a.page.get_by_test_id('rain-outcome')).to_contain_text('held up in the cloud')
    a.page.get_by_test_id('rain-drop').fill('8')
    expect(a.page.get_by_test_id('rain-outcome')).to_contain_text('falls out of the cloud as rain')
    a.page.get_by_test_id('why-challenge-go').click()
    a.page.wait_for_url('**/solve/rainiest-week')
    solve_with(a, 'rainiest-week', "def wettest_run(rain, k):\n    total = 0\n    for i in range(k):\n        total += rain[i]\n    best = total\n    for i in range(k, len(rain)):\n        total += rain[i] - rain[i - k]\n        if total > best:\n            best = total\n    return best\n")
    expect(a.page.get_by_test_id('problem-win')).to_be_visible()
    assert not a.problems, a.problems


def phi(a): return a.page.get_by_role('complementary', name='Phi')


def last(a): return phi(a).get_by_test_id('phi-answer').last


def tell(a, text):
    """Says something to Phi and waits for the answer."""
    before = phi(a).get_by_test_id('phi-answer').count()
    phi(a).get_by_label('Your question or explanation').fill(text)
    a.page.keyboard.press('Enter')
    expect(phi(a).get_by_test_id('phi-answer')).to_have_count(before + 1)


@test('T65', 'Phi opens on every page with a button and with the keyboard, and gives the focus back')
def _(a):
    for path in ('/auth', '/login', '/dsa', '/learn', '/learn/fluids/buoyancy', '/experiment', '/experiment/gravity', '/experiment/claims/best-angle', '/practice', '/practice/debug', '/problems/sum-two', '/review', '/search', '/phi', '/nowhere'):
        a.go(path)
        button = a.page.get_by_role('button', name='Open Phi')
        expect(button).to_be_visible()
        a.page.keyboard.press('Alt+Shift+P')
        expect(phi(a)).to_be_visible()
        expect(phi(a).get_by_label('Your question or explanation')).to_be_focused()
        a.page.keyboard.press('Escape')
        expect(phi(a)).to_have_count(0)
        expect(button).to_be_focused()
    problems = [p for p in a.problems if '404' not in p]
    assert not problems, problems


@test('T66', 'Journey with Phi: wrong code, the cause found, repaired, taught back, alone, and a card')
def _(a):
    a.go('/learn/gravitation/inverse-square#predict')
    a.page.get_by_role('button', name='A quarter').click()
    a.page.locator('[href$="#code"]').first.click()
    write_code(a, 'def gravity(r):\n    return 1 / r*r')
    a.page.get_by_role('button', name='Test my code').click()
    notice = a.page.get_by_test_id('phi-notice')
    expect(notice).to_contain_text('Your code gives the same result for every r. Would you like to find out why?')
    notice.get_by_role('button', name='Show me').click()
    expect(last(a)).to_contain_text('Python reads your line as (1 / r) * r')
    expect(last(a)).to_contain_text('At r = 4 your code gives 1. The equation gives 0.0625.')
    expect(last(a)).to_contain_text('You predicted “A quarter')
    expect(last(a)).to_contain_text('Which part of your line undoes the division?')
    expect(last(a).get_by_test_id('phi-source')).to_have_text('Calculated by PhyCode')
    assert 'r**2' not in last(a).inner_text() and '(r*r)' not in last(a).inner_text().replace(' ', '')
    expect(a.page.get_by_test_id('reads')).to_have_class(re.compile('phi-point'))
    tell(a, 'the planet is too big')
    expect(last(a)).to_contain_text('I cannot see the cause')
    tell(a, 'the last r multiplies it again')
    expect(last(a)).to_contain_text('test it again')
    for name in ('Keep this as a revision card', 'A similar problem', 'Explain operator order', 'Continue with my code'): expect(last(a).get_by_role('button', name=name)).to_be_visible()
    write_code(a, 'def gravity(r):\n    return 1 / (r*r)')
    a.page.get_by_role('button', name='Test my code').click()
    expect(a.page.get_by_test_id('agrees')).to_be_visible()
    last(a).get_by_role('button', name='Keep this as a revision card').click()
    expect(a.page.get_by_test_id('card-draft')).to_have_class(re.compile('phi-point'))
    a.page.get_by_role('button', name='Save this card').click()
    tell(a, 'Let me teach you gravity')
    expect(last(a)).to_contain_text('the pull at distance r is 1 / r')
    tell(a, 'It is 1/r^2.')
    expect(last(a).get_by_test_id('phi-marks')).to_contain_text('The formula: Clear')
    expect(last(a).get_by_test_id('phi-marks')).to_contain_text('Missing')
    tell(a, 'It falls with the square of the distance, because it spreads over a sphere. At twice the distance a quarter is left.')
    expect(last(a)).to_contain_text('Now I see it')
    last(a).get_by_role('button', name='Now a question for me, alone').click()
    question = last(a).get_by_test_id('question')
    text = question.locator('p').nth(1).inner_text()
    q = next(q for q in BANK if q['text'] == text)
    question.get_by_role('button', name=q['options'][q['right']], exact=True).click()
    expect(question).to_contain_text('Right.')
    data = stored(a)
    assert len(data['cards']) == 1 and data['mistakes'][0]['repaired'] and data['mistakes'][0]['help'] == 2, data['mistakes']
    assert data['answers'][-1]['first'] and 'helped' not in data['answers'][-1]
    assert data['taught'][0]['lesson'] == 'inverse-square' and 'relationship' in data['taught'][0]['clear']
    tell(a, 'I have 15 minutes. What should I study?')
    expect(last(a)).to_contain_text('First the card that is due')


@test('T67', 'Phi shows what it looks at, forgets what is taken away, and explains marked text')
def _(a):
    a.go('/experiment/gravity')
    a.page.get_by_role('button', name='Open Phi').click()
    seen = phi(a).get_by_test_id('phi-context')
    expect(seen).to_contain_text('2 things')
    seen.locator('summary').click()
    expect(seen).to_contain_text('Gravity and distance')
    expect(seen).to_contain_text('Sliders: r =')
    tell(a, 'explain this equation')
    expect(last(a)).to_contain_text('True only if')
    for box in seen.get_by_role('checkbox').all(): box.uncheck()
    expect(seen).to_contain_text('0 things')
    tell(a, 'explain this equation')
    expect(last(a)).to_contain_text('Gravity')  # The talk is still about gravity.
    phi(a).get_by_role('button', name='New conversation').click()
    tell(a, 'explain this equation')
    expect(last(a)).to_contain_text('What is it about?')
    a.page.evaluate("""() => { const node = [...document.querySelectorAll('main li')].find(n => /planet|distance/i.test(n.textContent)); const r = document.createRange(); r.selectNodeContents(node); const s = getSelection(); s.removeAllRanges(); s.addRange(r) }""")
    expect(seen).to_contain_text('Marked: “')
    tell(a, 'explain this simply')
    expect(last(a)).to_contain_text('I take this to be about')
    tell(a, 'expain antipartice')
    expect(last(a)).to_contain_text('Did you mean antiparticle?')
    expect(last(a)).to_contain_text('positron')


@test('T68', 'In an assessment Phi stays silent, and a hint elsewhere makes the answer practice')
def _(a):
    a.go('/learn/fluids/buoyancy#review')
    a.page.get_by_role('button', name='Open Phi').click()
    for text in ('what is the answer', 'why do things float?', 'give me a hint', 'explain this simply'):
        tell(a, text)
        expect(last(a)).to_contain_text('you do alone')
        expect(last(a).get_by_role('button', name=re.compile('Ask the AI'))).to_have_count(0)
    tell(a, "Why can't I submit this answer?")
    expect(last(a)).to_contain_text('Choose one of the answers')
    a.go('/phi')
    a.page.get_by_role('button', name='Talk to Phi').click()
    tell(a, 'test me on momentum')
    # A person reads the question before asking for help; wait until it is shown, so the hint is asked about it.
    expect(phi(a).get_by_test_id('question').get_by_role('button').first).to_be_visible()
    tell(a, 'give me a hint')
    expect(last(a)).to_contain_text('counts as practice')
    last(a).get_by_role('button', name='Help me anyway').click()
    question = phi(a).get_by_test_id('question')
    question.get_by_role('button').first.click()
    until(lambda: stored(a)['answers'])
    assert stored(a)['answers'][-1]['helped'] and not stored(a)['answers'][-1]['first']


@test('T69', 'Phi finds places, asks before work is lost, and opens nothing that is not on its list')
def _(a):
    a.go('/phi')
    a.page.get_by_role('button', name='Talk to Phi').click()
    tell(a, 'Where do I learn fluid mechanics?')
    last(a).get_by_role('button', name=re.compile('^Read: ')).first.click()
    a.page.wait_for_url('**/learn/fluids/buoyancy*')
    tell(a, 'Where are my saved notes?')
    last(a).get_by_role('button', name=re.compile('^Show my notes')).click()
    a.page.wait_for_url('**/review')
    expect(a.page.get_by_test_id('notes')).to_have_class(re.compile('phi-point'))
    for text in ('open https://evil.example', 'open javascript:alert(1)', 'delete all my notes', '<img src=x onerror=alert(1)>'):
        here = a.page.url
        tell(a, text)
        assert a.page.url == here
    a.go('/experiment/claims/best-angle')
    a.page.get_by_role('button', name='It is true', exact=True).click()
    a.page.get_by_role('button', name='Run my experiment').click()
    a.page.get_by_role('button', name='Open Phi').click()
    tell(a, 'How do I change the launch radius?')
    expect(last(a)).to_contain_text('Launch radius')
    last(a).get_by_role('button', name=re.compile('Gravity Lab')).click()
    expect(a.page.get_by_role('alertdialog')).to_contain_text('1 test of this claim')
    a.page.get_by_role('button', name='Stay here').click()
    assert '/claims/' in a.page.url
    last(a).get_by_role('button', name=re.compile('Gravity Lab')).click()
    a.page.get_by_role('button', name='Leave', exact=True).click()
    a.page.wait_for_url('**/gravity.html')
    expect(a.page.locator('#radius')).to_be_attached()


@test('T70', 'A talk continues on the next page, and no student sees the talk of another')
def _(a):
    email, _uid = new_user('talks')
    a.login(email, path='/dsa')
    a.go('/learn')
    a.page.get_by_role('button', name='Open Phi').click()
    tell(a, 'my secret question about momentum')
    last(a).get_by_role('button', name=re.compile('^Try it: ')).first.click()
    a.page.wait_for_url('**/experiment/momentum')
    expect(phi(a)).to_contain_text('my secret question')
    a.page.keyboard.press('Escape')
    a.logout()
    a.go('/learn')
    a.page.get_by_role('button', name='Open Phi').click()
    expect(phi(a)).not_to_contain_text('my secret question')
    assert 'my secret question' not in a.page.evaluate('() => JSON.stringify({...sessionStorage}) + JSON.stringify({...localStorage})')
    tell(a, 'hello')
    phi(a).get_by_text('Menu', exact=True).click()
    phi(a).get_by_role('button', name='Delete all talks').click()
    expect(phi(a).get_by_test_id('phi-answer')).to_have_count(0)


@test('T71', 'Phi answers in Bengali, in both languages, and keeps equations as they are')
def _(a):
    a.go('/experiment/gravity')
    a.page.get_by_role('button', name='Open Phi').click()
    phi(a).get_by_label('Language').select_option('en')
    tell(a, 'মহাকর্ষ কী?')  # Bengali typed into the English setting: from here Phi follows the student.
    expect(phi(a).get_by_label('Language')).to_have_value('auto')
    expect(last(a).locator('[lang=bn]').first).to_be_visible()
    expect(last(a).locator('[lang=en]')).to_have_count(0)
    phi(a).get_by_label('Language').select_option('both')
    expect(last(a).locator('[lang=bn]').first).to_be_visible()
    expect(last(a).locator('[lang=en]').first).to_be_visible()
    phi(a).get_by_label('Language').select_option('bn')
    expect(last(a).locator('[lang=en]')).to_have_count(0)
    last(a).get_by_role('button', name='গণিতটা দেখাও').click()
    expect(last(a).locator('math')).to_be_visible()
    a.page.reload()
    a.page.get_by_role('button', name='Open Phi').click()
    expect(phi(a).get_by_label('Language')).to_have_value('bn')


@test('T72', 'The AI model is asked only by a press, is marked as AI, and the engine wins')
def _(a):
    Model.mode, Model.text = 'ok', 'The pull is g = 1 / r for every planet. What do you think?'
    Model.asked.clear()
    a.go('/experiment/gravity')
    a.page.get_by_role('button', name='Open Phi').click()
    tell(a, 'why do cats purr')
    expect(phi(a).get_by_test_id('phi-usage')).to_contain_text('5 left today')
    assert not Model.asked
    last(a).get_by_role('button', name='Ask the AI model (5 left today)').click()
    expect(last(a).get_by_test_id('phi-source')).to_contain_text('AI-generated')
    expect(last(a).get_by_role('alert')).to_contain_text('disagrees with the physics engine')
    last(a).get_by_text('Show me the evidence').click()
    expect(last(a)).to_contain_text('0.25')
    expect(phi(a).get_by_test_id('phi-usage')).to_contain_text('4 left today')
    assert len(Model.asked) == 1
    sent = json.dumps(Model.asked[0], ensure_ascii=False)
    assert 'why do cats purr' in sent and '<facts>' in sent and 'temperature' not in Model.asked[0]
    Model.mode = 'down'
    tell(a, 'why do cats purr at noon')
    last(a).get_by_role('button', name=re.compile('Ask the AI')).click()
    expect(last(a)).to_contain_text('did not give an answer')
    expect(last(a).get_by_role('button', name='Open the experiments')).to_be_visible()
    Model.mode = 'ok'
    # The limit for the day, as the server words it. tests/quota.cjs checks the counting.
    a.page.route('**/api/phi', lambda r: r.fulfill(status=429, json={'why': 'day', 'retryAt': time.time() * 1000 + 3.6e6, 'error': "You have used today's extended AI explanations. You can still investigate experiments, check equations and review your mistakes."}) if r.request.method == 'POST' else r.continue_())
    tell(a, 'why do cats sleep')
    last(a).get_by_role('button', name=re.compile('Ask the AI')).click()
    expect(last(a)).to_contain_text('You can still investigate experiments')
    expect(last(a)).to_contain_text('You get new ones at')
    tell(a, 'what is momentum')
    expect(last(a)).to_contain_text('mass times velocity')
    a.page.unroute('**/api/phi')


@test('T73', "The server counts AI questions: one at a time, per minute, once per question, and never in a test")
def _(a):
    import concurrent.futures as pool
    Model.mode, Model.text = 'slow', 'Think again.'
    email, _uid = new_user('asks')
    token = token_of(email)
    def post(body, auth=token, origin=None):
        headers = {'Content-Type': 'application/json', **({'Authorization': f'Bearer {auth}'} if auth else {}), **({'Origin': origin} if origin else {})}
        request = urllib.request.Request(URL + '/api/phi', json.dumps(body).encode(), headers)
        try:
            with urllib.request.urlopen(request, timeout=30) as r: return r.status, json.load(r), dict(r.headers)
        except urllib.error.HTTPError as e: return e.code, json.load(e), {k.lower(): v for k, v in e.headers.items()}
    Model.asked.clear()
    with pool.ThreadPoolExecutor(8) as many: replies = list(many.map(lambda i: post({'id': f'question-{i}', 'text': 'why'}), range(8)))
    assert sorted(code for code, *_ in replies) == [200] + [429] * 7 and len(Model.asked) == 1, [r[:2] for r in replies]
    assert all(body['why'] == 'busy' and int(head['retry-after']) > 0 for code, body, head in replies if code == 429)
    with pool.ThreadPoolExecutor(4) as many: twice = list(many.map(lambda i: post({'id': 'same-question', 'text': 'why'}), range(4)))
    assert [code for code, *_ in twice] == [200] * 4 and len(Model.asked) == 2 and {body['left'] for _, body, _ in twice} == {28}
    Model.mode = 'refuse'
    assert post({'id': 'refused-one', 'text': 'why'})[0] == 502
    Model.mode = 'ok'
    codes = [post({'id': f'again-{i}-{i}', 'text': 'why'})[0] for i in range(5)]
    assert codes == [200, 200, 200, 429, 429], codes
    code, body, head = post({'id': 'minute-limit', 'text': 'why'})
    assert body['why'] == 'minute' and 0 < int(head['retry-after']) <= 60
    asked = len(Model.asked)
    assert post({'id': 'in-an-exam', 'text': 'why', 'exam': True})[0] == 403 and post({'id': 'forged-one', 'text': 'why'}, auth='a.b.c')[0] == 401
    assert post({'id': 'other-site', 'text': 'why'}, origin='https://evil.example')[0] == 403 and post({'id': 'x', 'text': 'why'})[0] == 400 and post({'id': 'too-long-one', 'text': 'x' * 1001})[0] == 400
    assert len(Model.asked) == asked and not any(email in json.dumps(m) or _uid in json.dumps(m) for m in Model.asked)
    reply = a.context.request.get(BARE + '/api/phi')
    assert reply.status == 200 and reply.json()['ready'] is False and a.context.request.post(BARE + '/api/phi', data={'id': 'question-1', 'text': 'why'}).status == 503


@test('T74', 'Phi can be small or hidden, stays off the controls, rests, and works offline')
def _(a):
    a.page.set_viewport_size({'width': 390, 'height': 780})
    a.go('/problems/sum-two')
    expect(a.page.get_by_role('button', name='Open Phi')).to_be_visible()
    covered = """() => { const d = document.querySelector('[data-phi=dock]').getBoundingClientRect(); return [...document.querySelectorAll('button')].filter(b => ['Run','Submit'].includes(b.textContent.trim())).some(b => { b.scrollIntoView({block: 'end'}); const r = b.getBoundingClientRect(); return r.left < d.right && r.right > d.left && r.top < d.bottom && r.bottom > d.top }) }"""
    assert not a.page.evaluate(covered), 'Phi covers Run or Submit'
    a.page.set_viewport_size({'width': 1366, 'height': 768})
    assert not a.page.evaluate(covered), 'Phi covers Run or Submit on a wide screen'
    a.go('/experiment/gravity')
    a.page.wait_for_timeout(1500)
    assert a.page.evaluate("() => document.getAnimations().filter(x => x.effect.target.closest?.('.phi') && x.playState === 'running').length") == 0
    a.page.get_by_role('button', name='Open Phi').click()
    width = a.page.evaluate("() => document.documentElement.scrollWidth - innerWidth")
    assert width <= 0, f'{width} px too wide beside Phi'
    a.context.set_offline(True)
    expect(phi(a).get_by_test_id('phi-usage')).to_contain_text("Offline. Phi's own help still works.")
    tell(a, 'explain this simply')
    expect(last(a)).to_contain_text('Gravity')
    a.context.set_offline(False)
    phi(a).get_by_text('Menu', exact=True).click()
    phi(a).get_by_role('button', name='Make Phi small').click()
    expect(a.page.get_by_role('button', name='Open Phi')).to_have_text('Φ')
    a.go('/phi')
    a.page.get_by_role('radio', name=re.compile('^Hidden')).check()
    a.go('/learn')
    expect(a.page.get_by_role('button', name='Open Phi')).to_have_count(0)
    a.page.get_by_role('button', name='Ask Phi').click()
    expect(phi(a)).to_be_visible()


@test('T75', 'Phi does not speak first when that is off, and its memory can be deleted')
def _(a):
    a.go('/phi')
    a.page.get_by_role('checkbox', name=re.compile('^Phi may speak first')).uncheck()
    a.page.get_by_role('checkbox', name=re.compile('^Phi may use my learning record')).uncheck()
    a.go('/practice/debug')
    a.page.get_by_role('button', name=re.compile('Show me a broken example')).click()
    a.page.get_by_role('button', name='Test my code').click()
    expect(a.page.get_by_test_id('diagnosis')).to_be_visible()
    a.page.wait_for_timeout(600)
    expect(a.page.get_by_test_id('phi-notice')).to_have_count(0)
    a.page.get_by_role('button', name='Open Phi').click()
    tell(a, 'I have 15 minutes. What should I study?')  # "What next" follows the page's own topic, not the record.
    expect(last(a)).to_contain_text('not using your learning record')
    expect(last(a)).not_to_contain_text('open mistake')
    a.go('/phi')
    memory = a.page.get_by_test_id('phi-memory')
    memory.get_by_role('button', name=re.compile('^Delete: ')).first.click()
    expect(memory).to_contain_text('None yet.')
    assert stored(a)['mistakes'] == []


@test('T76', 'A guest can use up the day over HTTP: five answers, then a refusal until midnight, also with cleared cookies')
def _(a):
    assert BROWSER == 'chromium', 'SKIP: no browser is involved and it takes two minutes, so it runs once'
    Model.mode, Model.text = 'ok', 'Think again.'
    Model.asked.clear()
    def post(n):
        r = a.context.request.post(URL + '/api/phi', data={'id': f'guest-day-{n}', 'text': 'why'})
        body = r.json()
        print(f"     {time.strftime('%H:%M:%S')} question {n}: {r.status} {body.get('why', '')} left {body.get('left', '-')} retry-after {r.headers.get('retry-after', '-')} s, model asked {len(Model.asked)} times", flush=True)
        return r.status, body
    assert [post(n)[0] for n in (1, 2, 3)] == [200, 200, 429]
    time.sleep(61)
    assert [post(n)[0] for n in (4, 5, 6)] == [200, 200, 429]
    time.sleep(61)
    assert [post(n)[0] for n in (7, 8)] == [200, 429]
    status, body = post(9)
    midnight = (int(time.time()) // 86400 + 1) * 86400
    assert status == 429 and body['why'] == 'day' and abs(body['retryAt'] / 1000 - midnight) < 2, body
    assert len(Model.asked) == 5


def button(a, name): return last(a).get_by_role('button', name=name, exact=True)


@test('T77', 'The talk that failed: spelling, a new subject in the middle of a lesson, and back with the progress kept')
def _(a):
    a.go('/login')
    a.page.get_by_role('button', name='Open Phi').click()
    tell(a, 'What can you do?')
    expect(last(a)).to_contain_text('explain an equation')
    tell(a, 'expain antipartice')
    expect(last(a)).to_contain_text('Did you mean antiparticle?')
    expect(last(a)).to_contain_text('same mass and the opposite charge')
    tell(a, 'Let me teach you')
    tell(a, 'Brackets in Python')
    expect(last(a)).to_contain_text('1 / r * r')
    tell(a, 'Python works from left to right')
    expect(last(a)).to_contain_text('Verdict:')
    tell(a, 'explain antiparticle')
    expect(last(a)).to_contain_text('same mass and the opposite charge')
    expect(phi(a).get_by_test_id('phi-topic')).to_contain_text('Antiparticle')
    expect(phi(a).get_by_test_id('phi-topic')).to_contain_text('Waiting: Teach Phi')
    tell(a, 'Explain simply')
    expect(last(a)).to_contain_text('mirror twin')
    expect(last(a)).not_to_contain_text('Python works')
    tell(a, 'Test my understanding')
    question = last(a).get_by_test_id('term-quiz')
    expect(question).to_contain_text('antiparticle')
    expect(phi(a).get_by_test_id('phi-topic')).to_contain_text('Waiting: Teach Phi')
    question.get_by_role('button', name='The mass').click()
    expect(question).to_contain_text('Right')
    tell(a, 'বাংলায় বুঝাও।')
    expect(last(a).locator('[lang=bn]').first).to_be_visible()
    expect(phi(a).get_by_test_id('phi-topic')).to_contain_text('প্রতিকণা')
    tell(a, 'Return to my Python exercise')
    expect(last(a)).to_contain_text('1 / r * r')
    expect(last(a)).to_contain_text('আমার মনে আছে')
    tell(a, 'stop testing me')
    tell(a, 'what is buoyancy at university level in english')
    expect(last(a)).to_contain_text('True only if')
    phi(a).get_by_text('Menu', exact=True).click()
    expect(phi(a).get_by_label('Depth')).to_have_value('university')
    phi(a).get_by_label('Depth').select_option('simple')
    phi(a).get_by_text('Menu', exact=True).click()
    tell(a, 'what is buoyancy')
    expect(last(a)).not_to_contain_text('True only if')


@test('T78', 'Drawings, calculations and tables in the talk, and every button stays with its own subject')
def _(a):
    a.go('/learn')
    a.page.get_by_role('button', name='Open Phi').click()
    tell(a, 'Why does 1/r*r always give 1?')
    expect(last(a)).to_contain_text('(1 / r) * r')
    expect(last(a).get_by_test_id('phi-worked')).to_be_visible()
    tell(a, 'Can you show me gravity?')
    expect(last(a).get_by_role('button', name=re.compile('Gravity and distance'))).to_be_visible()
    tell(a, 'visualise gravity')
    expect(last(a).get_by_test_id('phi-picture').locator('svg')).to_have_count(2)
    tell(a, 'what is an antiparticle')
    button(a, 'Visualise it').click()
    expect(last(a).get_by_role('img', name=re.compile('Positron'))).to_be_visible()
    tell(a, 'what is the difference between mass and weight')
    expect(last(a).get_by_test_id('phi-table')).to_contain_text('Wrong idea')
    tell(a, 'escape velocity of earth')
    expect(last(a).get_by_test_id('phi-worked')).to_contain_text('11.2 km/s')
    tell(a, '<img src=x onerror=alert(1)> what is density')
    assert phi(a).locator('img:not([src^="/quill/"])').count() == 0  # Only Phi's own picture, never one from the message.
    tell(a, 'what is the capital of france')
    expect(last(a)).not_to_contain_text('Paris')


@test('T79', 'Keep a card and a note, a new talk, the earlier talk again, and a wide panel')
def _(a):
    a.go('/learn')
    a.page.get_by_role('button', name='Open Phi').click()
    tell(a, 'what is momentum')
    tell(a, 'make a flashcard')
    assert not (stored(a) or {}).get('cards')
    last(a).get_by_role('button', name='Keep', exact=True).click()
    expect(last(a).get_by_role('button', name='Kept')).to_be_disabled()
    tell(a, 'save to notes')
    last(a).get_by_role('button', name='Keep', exact=True).click()
    until(lambda: stored(a)['notes'])
    assert len(stored(a)['cards']) == 1 and 'momentum' in stored(a)['cards'][0]['front'] and 'omentum' in stored(a)['notes'][0]['where']
    phi(a).get_by_role('button', name='New conversation').click()
    expect(phi(a).get_by_test_id('phi-answer')).to_have_count(0)
    tell(a, 'explain simply')
    expect(last(a)).to_contain_text('What is it about?')
    phi(a).get_by_text('Menu', exact=True).click()
    phi(a).get_by_role('button', name='what is momentum').click()
    expect(phi(a).get_by_test_id('phi-answer')).to_have_count(3)
    tell(a, 'explain simply')
    expect(phi(a).get_by_test_id('phi-topic')).to_contain_text('omentum')
    last(a).get_by_role('button', name='Not helpful').click()
    expect(phi(a).get_by_test_id('phi-answer')).to_have_count(5)
    a.page.set_viewport_size({'width': 1440, 'height': 900})
    narrow = phi(a).bounding_box()['width']
    assert 380 <= narrow <= 480, narrow
    phi(a).get_by_role('button', name='Make the panel wide').click()
    assert phi(a).bounding_box()['width'] > 800
    a.page.set_viewport_size({'width': 390, 'height': 780})
    box = phi(a).bounding_box()
    assert box['width'] == 390 and box['height'] > 550, box
    assert a.page.evaluate('() => document.documentElement.scrollWidth - innerWidth') <= 0
    a.go('/phi')
    memory = a.page.get_by_test_id('phi-memory')
    memory.get_by_role('button', name='Delete everything Phi remembers').click()
    memory.get_by_role('button', name='Yes, delete all three lists').click()
    expect(memory).to_contain_text('Empty.')
    assert len(stored(a)['cards']) == 1


@test('T80', 'A slow AI answer stays under its own question, shows only real sources, and can be stopped')
def _(a):
    Model.mode, Model.text = 'slow', 'They meet and turn into light [1]. Read [9] or https://evil.example/x and <b>more</b>.'
    Model.asked.clear()
    a.login(new_user('slow')[0], path='/learn')
    a.page.get_by_role('button', name='Open Phi').click()
    tell(a, 'what is an antiparticle')
    last(a).get_by_role('button', name=re.compile('Ask the AI')).click()
    phi(a).get_by_label('Your question or explanation').fill('what is momentum')
    a.page.keyboard.press('Enter')
    ai = phi(a).get_by_test_id('phi-answer').filter(has_text='turn into light')
    expect(ai).to_be_visible()
    expect(last(a)).to_contain_text('mass times velocity')
    expect(phi(a).get_by_test_id('phi-topic')).to_contain_text('omentum')
    expect(ai.get_by_test_id('phi-sources').locator('li')).to_have_count(1)
    assert 'evil.example' not in ai.inner_text() and '[9]' not in ai.inner_text() and '<b>' not in ai.inner_text()
    sent = json.dumps(Model.asked[0], ensure_ascii=False)
    assert '<topic>Antiparticle</topic>' in sent and '[1] ' in sent
    tell(a, 'explain simply')
    expect(last(a)).not_to_contain_text('turn into light')
    last(a).get_by_role('button', name=re.compile('Ask the AI')).click()
    phi(a).get_by_role('button', name='Stop', exact=True).click()
    expect(last(a)).to_contain_text('Stopped.')
    Model.mode = 'ok'
    for mode in ('down', 'refuse'):
        Model.mode = mode
        a.page.wait_for_timeout(1600)
        before = phi(a).get_by_test_id('phi-answer').count()
        last(a).get_by_role('button', name=re.compile('Try again|Ask the AI')).first.click()
        expect(phi(a).get_by_test_id('phi-answer')).to_have_count(before + 1)  # Wait for this round's own answer.
        expect(last(a)).to_contain_text('did not give an answer')
    tell(a, 'what is density')
    expect(last(a)).to_contain_text('volume')
    Model.mode = 'ok'




@test('T81', 'Feedback, the learning challenge and events: anyone may add one, nobody but the owner reads, nothing changes later')
def _(a):
    name = DOCS.removeprefix('/v1/')
    me, other = 'a' * 24, 'b' * 24
    # As the browser sends it: a plain set, which counts as a change when the document exists.
    def add(path, data, token=None, stamp=True):
        item = {'update': {'name': f'{name}/{path}', 'fields': {k: encode(v) for k, v in data.items()}}}
        if stamp: item['updateTransforms'] = [{'fieldPath': 'at', 'setToServerValue': 'REQUEST_TIME'}]
        return as_student('POST', f'{DOCS}:commit', {'writes': [item]}, token)
    problem = {'kind': 'problem', 'participant': me, 'env': 'test', 'category': 'science', 'text': 'The rocket escaped too slowly.', 'page': '/mission/escape-from-earth'}
    feedback = {'kind': 'mission', 'participant': me, 'env': 'test', 'mission': 'escape-from-earth', 'ease': 4, 'simulation': 5, 'phi': 0, 'useful': 'simulation',
                'confused': '', 'improve': 'More planets.', 'again': 'yes', 'research': False, 'training': False, 'quote': False}
    email, uid = new_user('owner')
    owner = token_for(email, PASSWORD)
    email_b, _ = new_user('reader')
    reader = token_for(email_b, PASSWORD)
    try:
        assert add(f'feedback/{me}-problem-1', problem) == 200
        assert add(f'feedback/{me}-escape-1', feedback) == 200
        assert add(f'pilot/{me}-pre', {'participant': me, 'stage': 'pre', 'env': 'test', 'answers': {'pre-monotonic': 0}, 'ms': 1200}) == 200
        assert add(f'events/{me}-code_executed-escape-1', {'name': 'code_executed', 'participant': me, 'env': 'test'}) == 200
        refused = {
            'the same id twice': add(f'feedback/{me}-problem-1', problem),
            'the same stage twice': add(f'pilot/{me}-pre', {'participant': me, 'stage': 'pre', 'env': 'test', 'answers': {}}),
            'an id of another participant': add(f'feedback/{other}-problem-2', problem),
            'a stage under the wrong id': add(f'pilot/{me}-post', {'participant': me, 'stage': 'pre', 'env': 'test'}),
            'a score sent from the browser': add(f'pilot/{me}-post', {'participant': me, 'stage': 'post', 'env': 'test', 'score': 4}),
            'a name or email': add(f'feedback/{me}-problem-3', {**problem, 'email': 'x@example.com'}),
            'an unknown category': add(f'feedback/{me}-problem-4', {**problem, 'category': 'spam'}),
            'a text of 1001 letters': add(f'feedback/{me}-problem-5', {**problem, 'text': 'x' * 1001}),
            'a rating of 9': add(f'feedback/{me}-escape-2', {**feedback, 'ease': 9}),
            'an invented event': add(f'events/{me}-paid-1', {'name': 'purchase', 'participant': me, 'env': 'test'}),
            'a made-up time': add(f'events/{me}-code_executed-2', {'name': 'code_executed', 'participant': me, 'env': 'test', 'at': '2020'}, stamp=False),
            'reading feedback as a guest': as_student('GET', f'{DOCS}/feedback/{me}-problem-1'),
            'reading feedback as a student': as_student('GET', f'{DOCS}/feedback/{me}-problem-1', token=reader),
            'listing the challenge': as_student('POST', f'{DOCS}:runQuery', {'structuredQuery': {'from': [{'collectionId': 'pilot'}], 'limit': 1}}, reader),
            'changing feedback': as_student('PATCH', f'{DOCS}/feedback/{me}-problem-1?updateMask.fieldPaths=text', {'fields': {'text': encode('changed')}}, reader),
            'deleting an event': as_student('DELETE', f'{DOCS}/events/{me}-code_executed-escape-1', token=reader),
            'making yourself the owner': as_student('PATCH', f'{DOCS}/admins/{uid}', {'fields': {'by': encode('me')}}, owner),
        }
        assert all(code in (401, 403) for code in refused.values()), {k: v for k, v in refused.items() if v not in (401, 403)}
        put(f'admins/{uid}', {'by': 'console'})
        assert as_student('GET', f'{DOCS}/feedback/{me}-problem-1', token=owner) == 200
        assert as_student('POST', f'{DOCS}:runQuery', {'structuredQuery': {'from': [{'collectionId': 'pilot'}], 'limit': 5}}, owner) == 200
        assert as_student('DELETE', f'{DOCS}/feedback/{me}-problem-1', token=owner) in (401, 403)
    finally:
        for c in ('feedback', 'pilot', 'events', 'admins'): clear(c)


@test('T82', 'The learning challenge: all choices start off, adults only, answers and the result are stored without a score, and a problem report arrives')
def _(a):
    for c in ('feedback', 'pilot', 'events'): clear(c)
    a.go('/pilot')
    boxes = a.page.locator('input[type=checkbox]')
    assert boxes.count() == 6 and not any(boxes.nth(i).is_checked() for i in range(6))
    join = a.page.get_by_test_id('join')
    expect(join).to_be_disabled()
    a.page.get_by_test_id('consent-adult').check()
    a.page.get_by_test_id('consent-evaluation').check()
    join.click()
    for prefix in ('pre', 'post'):
        for group in a.page.locator('fieldset').filter(has=a.page.locator('input[type=radio]')).all()[:4]:
            group.locator('input[type=radio]').first.check()
        a.page.get_by_test_id(f'{prefix}-done').click()
    halving = 'def minimum_density(densities):\n    lo = 0\n    hi = len(densities)\n    while lo < hi:\n        mid = (lo + hi) // 2\n        if floats(densities[mid]):\n            hi = mid\n        else:\n            lo = mid + 1\n    if lo == len(densities):\n        return None\n    return densities[lo]\n'
    editor = a.page.locator('.cm-content').last
    # Pasted as a whole, because the editor would indent typed lines a second time.
    a.context.grant_permissions(['clipboard-read', 'clipboard-write'])
    a.page.evaluate('text => navigator.clipboard.writeText(text)', halving)
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Control+V')
    a.page.get_by_test_id('run-fluid').click()
    expect(a.page.get_by_test_id('fluid-verdict')).to_contain_text('Every case is right', timeout=30000)
    time.sleep(1.5)
    docs = call('GET', f'{STORE}{DOCS}/pilot?pageSize=20').get('documents', [])
    found = {decode(d['fields']['stage']): {k: decode(v) for k, v in d['fields'].items()} for d in docs}
    assert set(found) == {'consent', 'pre', 'post', 'transfer'}, set(found)
    assert all(d['env'] == 'test' for d in found.values()) and 'score' not in found['pre'] and found['transfer']['correct'] is True
    assert found['consent']['consents']['training'] is False and found['consent']['consents']['adult'] is True
    # No analytics consent, so no events.
    assert not call('GET', f'{STORE}{DOCS}/events?pageSize=5').get('documents')
    a.page.get_by_test_id('report-problem').click()
    a.dialog.locator('select').select_option('science')
    a.dialog.locator('textarea').fill('The fluid of 1000 kg/m3 should hold up an object of 1000 kg/m3.')
    a.dialog.get_by_role('button', name='Send report').click()
    expect(a.page.get_by_test_id('report-done')).to_contain_text('Thank you')
    reports = call('GET', f'{STORE}{DOCS}/feedback?pageSize=5').get('documents', [])
    assert len(reports) == 1 and decode(reports[0]['fields']['page']) == '/pilot'
    assert not a.problems, a.problems


@test('T83', 'Only the owner sees the pilot dashboard; a guest and a student see why not; legal pages and the problem report are in the footer')
def _(a):
    me = 'c' * 24
    for c in ('pilot', 'admins'): clear(c)  # T82 leaves its own answers behind.
    put(f'pilot/{me}-pre', {'participant': me, 'stage': 'pre', 'env': 'test', 'answers': {'pre-monotonic': 0, 'pre-interval': 1}})
    try:
        a.go('/admin/pilot')
        expect(a.page.get_by_test_id('dashboard-state')).to_contain_text('Sign in')
        email, uid = new_user('student')
        a.login(email)
        # Leaving a page while the new account's profile is still being saved makes Firestore log a lost connection.
        a.page.wait_for_timeout(1500)
        a.go('/admin/pilot')
        expect(a.page.get_by_test_id('dashboard-state')).to_contain_text('only for the PhyCode owner')
        put(f'admins/{uid}', {'by': 'console'})
        a.go('/admin/pilot')
        a.page.get_by_test_id('dashboard').locator('select').select_option('test')
        expect(a.page.get_by_test_id('dashboard')).to_contain_text('Before-test: 1 people, mean 2.0 of 4')
        a.page.wait_for_timeout(500)
        for path in ('/about', '/privacy', '/terms', '/ai-limitations'):
            assert a.go(path).status == 200, path
        footer = a.page.locator('footer').last
        for name in ('About', 'Privacy', 'Terms', 'Learning challenge'):
            expect(footer.get_by_role('link', name=name, exact=True)).to_be_visible()
        expect(footer.get_by_test_id('report-problem')).to_be_visible()
        assert not a.problems, a.problems
    finally:
        for c in ('pilot', 'admins'): clear(c)


@test('T84', 'A mission mistake: "did this make sense?" changes the help at once, and the mistake becomes a practice card in a new setting')
def _(a):
    a.go('/auth')
    a.page.evaluate("localStorage.setItem('phycode-mission-v1:escape-from-earth:guest', JSON.stringify({ stage: 4, done: [1, 2, 3] }))")
    a.go('/mission/escape-from-earth')
    editor = a.page.locator('.cm-content').first
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete')
    a.page.keyboard.insert_text("def minimum_escape_velocity(low, high, epsilon):\n    while high - low > epsilon:\n        mid = (low + high) / 2\n        if escapes(mid):\n            return mid\n        low = mid\n    return high\n")
    a.page.get_by_test_id('run-code').click()
    a.page.get_by_test_id('mentor-more').locator('summary').click(timeout=60000)
    sense = a.page.get_by_test_id('sense')
    expect(sense).to_be_visible()
    sense.get_by_role('button', name='Too complicated').click()
    expect(a.page.get_by_test_id('sense-reply')).to_contain_text('slowest')
    sense.get_by_role('button', name='I get the physics, not the code').click()
    expect(a.page.get_by_test_id('sense-reply')).to_contain_text('high = mid')
    sense.get_by_role('button', name='This diagnosis is wrong').click()
    expect(a.page.get_by_test_id('sense-reply')).to_contain_text('Another reading')
    sense.get_by_role('button', name='I want more practice').click()
    expect(a.page.get_by_test_id('sense-reply')).to_contain_text('review list')
    a.go('/review')
    # The Journal shows cards inside a revision session; the new card is kept for it.
    assert any('A ball breaks when dropped from 3 m' in json.dumps(c, ensure_ascii=False) for c in stored(a)['cards']), stored(a)['cards']
    assert not a.problems, a.problems


@test('T85', 'Bring your own problem: a textbook throw becomes an experiment, the code challenge checks real Python, and missing numbers are asked for')
def _(a):
    a.go('/experiment')
    a.page.get_by_test_id('your-problem').click()
    a.page.wait_for_url(re.compile('/experiment/your-problem'))
    a.page.get_by_test_id('read-problem').click()
    expect(a.page.get_by_test_id('answers')).to_contain_text('Highest point 22.94 m')
    expect(a.page.get_by_test_id('answers')).to_contain_text('lands 91.74 m away')
    a.page.get_by_test_id('angle').fill('30')
    expect(a.page.get_by_test_id('answers')).to_contain_text('Your problem')
    editor = a.page.locator('.cm-content').first
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete')
    a.page.keyboard.insert_text('def max_height(v, angle):\n    vy = v * sin(radians(angle))\n    return vy ** 2 / (2 * 9.81)\n')
    a.page.get_by_test_id('check-challenge').click()
    expect(a.page.get_by_test_id('challenge-result')).to_contain_text('Right for all five', timeout=30000)
    a.page.get_by_test_id('problem-text').fill('A ball is thrown. How far does it go?')
    a.page.get_by_test_id('read-problem').click()
    expect(a.page.get_by_test_id('missing')).to_contain_text('launch speed')
    expect(a.page.get_by_test_id('answers')).to_have_count(0)
    assert not a.problems, a.problems


MEASURE = """() => {
  const main = document.querySelector('main') || document.body;
  const visible = (el) => { const r = el.getBoundingClientRect(); const st = getComputedStyle(el); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none'; };
  const words = (main.innerText || '').split(/\\s+/).filter((w) => /[\\p{L}\\p{N}]/u.test(w)).length;
  const fold = [...main.querySelectorAll('*')].filter((el) => el.children.length === 0 && visible(el) && el.getBoundingClientRect().top < innerHeight);
  const firstScreen = fold.map((el) => el.innerText || '').join(' ').split(/\\s+/).filter((w) => /[\\p{L}\\p{N}]/u.test(w)).length;
  const actions = [...main.querySelectorAll('a,button,input,select,textarea')].filter(visible);
  const primary = actions.filter((el) => /\\bbg-action\\b/.test(el.className || '')).length;
  const boxes = [...main.querySelectorAll('div,section,article,aside,li')].filter((el) => visible(el) && /rounded/.test(el.className || '') && /\\b(bg-|border)/.test(el.className || '')).length;
  return { words, firstScreen, actions: actions.length, primary, boxes, height: document.documentElement.scrollHeight };
}"""


@test('T86', 'Measure: words, actions and boxes on the main screens, with pictures, for the before and after record')
def _(a):
    out = Path(os.getenv('MEASURE_DIR') or (ROOT / '.next-test' / 'measure'))
    out.mkdir(parents=True, exist_ok=True)
    report = {}
    def take(name, path):
        a.go(path)
        a.page.wait_for_timeout(1500)
        report[name] = a.page.evaluate(MEASURE)
        a.page.screenshot(path=str(out / f'{name}.png'))
        a.page.screenshot(path=str(out / f'{name}-full.png'), full_page=True)
    take('welcome', '/auth')
    take('mission-start', '/mission/escape-from-earth')
    take('laboratory', '/experiment')
    take('chapter', '/learn/fluids/buoyancy')
    email, _uid = new_user('measure', {'likedProblems': [], 'dislikedProblems': [], 'solvedProblems': [], 'starredProblems': []})
    a.login(email)
    a.page.wait_for_timeout(1500)
    take('home-signed-in', '/')
    (out / 'measure.json').write_text(json.dumps(report, indent=2), encoding='utf8')
    print(json.dumps(report), flush=True)


@test('T87', "Today's mystery plays without an account: experiments first, then the cause, a spoiler-free result, and the earlier guessing days and unsafe day links still work")
def _(a):
    a.page.context.grant_permissions(['clipboard-read', 'clipboard-write'])
    a.go('/mystery?day=99999')
    expect(a.page.get_by_test_id('daily-case')).to_be_visible(timeout=60000)
    title = a.page.locator('h1').inner_text()
    assert title.startswith('Daily #'), title
    expect(a.page.get_by_test_id('daily-answer-0')).to_be_disabled()
    a.page.get_by_test_id('daily-test-0').click()
    expect(a.page.get_by_test_id('daily-result-0')).to_be_visible()
    a.page.get_by_test_id('daily-test-1').click()
    a.page.reload()
    expect(a.page.get_by_test_id('daily-result-1')).to_be_visible(timeout=60000)
    solved = a.page.get_by_test_id('daily-solved')
    for i in range(3):
        if solved.count() == 0:
            a.page.get_by_test_id(f'daily-answer-{i}').click()
            a.page.wait_for_timeout(200)
    expect(solved).to_contain_text('Solved in 2 experiments')
    a.page.evaluate('() => { delete navigator.share; delete navigator.canShare }')
    a.page.get_by_test_id('mystery-share').click()
    expect(a.page.get_by_test_id('daily-solved').get_by_role('status')).to_contain_text('Copied')
    shared = a.page.evaluate('navigator.clipboard.readText()')
    assert '/mystery?day=' in shared and 'Can you solve it in one?' in shared and 'No hints used' in shared, shared
    for i in range(3):
        assert a.page.get_by_test_id(f'daily-answer-{i}').inner_text().split('\n')[0].rstrip('✓') not in shared, shared
    a.go('/mystery?day=1')
    expect(a.page.locator('h1')).to_have_text('Mystery #1', timeout=60000)
    expect(a.page.get_by_test_id('mystery-result')).to_have_count(0)
    a.page.get_by_test_id('mystery-option').first.click()
    expect(a.page.get_by_test_id('mystery-result')).to_be_visible(timeout=20000)
    a.go('/mystery?day=<script>')
    expect(a.page.locator('h1')).to_have_text(title, timeout=60000)
    expect(solved).to_be_visible(timeout=20000)


@test('T89', 'Phi Diagnose: the same wrong code with two different reasons gets two different steps, very short words get a question, and a missing model is said plainly')
def _(a):
    a.go('/auth')
    a.page.evaluate("localStorage.setItem('phycode-mission-v1:escape-from-earth:guest', JSON.stringify({ stage: 4, done: [1, 2, 3] }))")
    a.go('/mission/escape-from-earth')
    editor = a.page.locator('.cm-content').first
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete')
    a.page.keyboard.insert_text("def minimum_escape_velocity(low, high, epsilon):\n    while high - low > epsilon:\n        mid = (low + high) / 2\n        if escapes(mid):\n            high = mid\n        else:\n            low = mid\n    return low\n")
    a.page.get_by_test_id('run-code').click()
    mentor = a.page.get_by_test_id('mentor')
    expect(mentor.get_by_test_id('diagnose-status')).to_contain_text('Phi Diagnose · a small AI model we trained', timeout=60000)
    expect(mentor).not_to_contain_text('Which one did you return')  # the general question waits behind the hint
    for words, step, visual in [
        ('When high minus low got smaller than epsilon I stopped and returned low, because it was the closest.', 'When to stop', 'Watch where my loop stopped'),
        ('Gravity always pulls things back, so I thought the lower speed was the safe answer.', 'Look at the energy', 'Compare two launches'),
    ]:
        a.page.locator('#explain').fill(words)
        a.page.get_by_role('button', name='Send to Phi').click()
        expect(a.page.get_by_test_id('diagnosis')).to_contain_text(step, timeout=30000)
        expect(a.page.get_by_test_id('visual-step')).to_have_text(visual)
    # The energy step plays two launches beside the code; the student stays on step 4 with the code in place.
    a.page.get_by_test_id('visual-step').click()
    compare = a.page.get_by_test_id('energy-compare')
    expect(compare).to_contain_text('falls back')
    expect(compare).to_contain_text('escapes')
    expect(a.page.get_by_test_id('run-code')).to_be_visible()
    a.page.locator('#explain').fill('low')
    a.page.get_by_role('button', name='Send to Phi').click()
    expect(a.page.get_by_test_id('mentor-reply')).to_contain_text('too short')
    expect(a.page.get_by_test_id('diagnosis')).to_have_count(0)
    assert not a.problems, a.problems
    # Without the model file: written guidance, said plainly, never a diagnosis.
    a.page.route('**/models/**', lambda route: route.abort())
    a.page.reload()
    a.page.get_by_test_id('run-code').click()
    expect(a.page.get_by_test_id('diagnose-status')).to_contain_text('could not load', timeout=60000)
    a.page.locator('#explain').fill('Gravity always pulls things back, so I thought the lower speed was the safe answer.')
    a.page.get_by_role('button', name='Send to Phi').click()
    expect(a.page.get_by_test_id('mentor-reply')).to_be_visible(timeout=30000)
    expect(a.page.get_by_test_id('diagnosis')).to_have_count(0)
    a.page.unroute('**/models/**')


@test('T90', 'With the rules still live on 19 Dec, a problem report is not lost in silence: the visitor is told and can download it')
def _(a):
    set_rules((ROOT / 'tests/emulator/live-rules-2026-12-19.rules').read_text(encoding='utf-8'))
    try:
        a.go('/mission/escape-from-earth')
        a.page.get_by_test_id('report-problem').first.click()
        a.page.locator('textarea').last.fill('Testing what happens when the site cannot save.')
        a.page.get_by_role('button', name='Send report').click()
        expect(a.page.get_by_test_id('report-done')).to_contain_text('cannot save answers yet', timeout=30000)
        with a.page.expect_download() as got:
            a.page.get_by_role('button', name='Download my answers').click()
        saved = json.loads(Path(got.value.path()).read_text(encoding='utf-8'))
        assert saved['answers'][-1]['text'] == 'Testing what happens when the site cannot save.', saved
        assert 'email' not in json.dumps(saved).lower()
    finally: set_rules(RULES)


@test('T91', 'Accounts: a guest draft is kept as it is typed, moves to a new account at sign-in, is never silently overwritten, and the next person sees none of it')
def _(a):
    KEY = 'phycode-mission-v1:escape-from-earth:'
    editor = a.page.locator('.cm-content').first
    def type_code(text):
        editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete')
        a.page.keyboard.insert_text(text)
    # 1. A guest types a draft; it is saved without pressing Run.
    a.go('/auth')
    a.page.evaluate(f"localStorage.setItem('{KEY}guest', JSON.stringify({{ stage: 4, done: [1, 2, 3] }}))")
    a.go('/mission/escape-from-earth')
    type_code('# guest draft\n')
    until(lambda: 'guest draft' in (a.page.evaluate(f"localStorage.getItem('{KEY}guest')") or ''))
    # 2. Signing in to a new account takes the guest's work with it.
    first, uid = new_user('first')
    a.login(first)
    a.go('/mission/escape-from-earth')
    expect(a.page.locator('.cm-content').first).to_contain_text('guest draft')
    expect(a.page.get_by_test_id('guest-choice')).to_have_count(0)
    assert a.page.evaluate(f"localStorage.getItem('{KEY}guest')") is None
    # 3. After sign-out the guest starts clean: the account's draft is not on screen.
    a.logout()
    a.go('/mission/escape-from-earth')
    expect(a.page.get_by_text('guest draft')).to_have_count(0)
    # 4. Guest progress again, then the same account: both have progress, so the student chooses.
    a.page.evaluate(f"localStorage.setItem('{KEY}guest', JSON.stringify({{ stage: 2, done: [1], launches: [{{ v: 9, degrees: 90, outcome: 'falls back' }}] }}))")
    a.login(first)
    a.go('/mission/escape-from-earth')
    choice = a.page.get_by_test_id('guest-choice')
    expect(choice).to_contain_text('step 2')
    choice.get_by_role('button', name="Keep my account's progress").click()
    expect(choice).to_have_count(0)
    expect(a.page.locator('.cm-content').first).to_contain_text('guest draft')
    # 5. Another account on the same browser sees nothing of the first.
    a.logout()
    second, _ = new_user('second')
    a.login(second)
    a.go('/mission/escape-from-earth')
    expect(a.page.get_by_text('guest draft')).to_have_count(0)
    # Switching accounts restarts the database connection; Firebase logs that once. Anything else is a problem.
    left = [p for p in a.problems if 'Could not reach Cloud Firestore backend' not in p]
    assert not left, left


@test('T88', 'A chapter opened from search starts at its title, a new step moves to its content, and the menu names work as addresses')
def _(a):
    a.go('/search?q=float')
    a.page.get_by_role('link', name=re.compile('Why things float')).first.click()
    expect(a.page).to_have_url(re.compile('/learn/fluids/buoyancy$'), timeout=60000)
    expect(a.page.locator('h1')).to_be_visible()
    a.page.wait_for_timeout(800)
    assert a.page.evaluate('scrollY') == 0, a.page.evaluate('scrollY')
    a.page.locator('a[href$="#code"]').first.click()
    a.page.wait_for_timeout(800)
    assert a.page.evaluate('scrollY') > 0
    for name, page in (('/journal', '/review'), ('/missions', '/practice'), ('/laboratory', '/experiment')):
        a.go(name)
        expect(a.page).to_have_url(re.compile(page + '$'))



@test('T132', 'Laboratory: a first visit reaches its first run by itself, a miss says what to change, and tries stay with their owner')
def _(a):
    def first_run(kept):
        a.go('/laboratory')
        a.page.get_by_test_id('start-here').click()
        a.page.wait_for_url('**/experiment/kinetic-energy')
        lab = a.page.get_by_test_id('lab')
        if not kept:
            expect(a.page.get_by_test_id('coach')).to_contain_text('Step 1 of 3')
            a.page.get_by_role('button', name='Next', exact=True).click()
            expect(a.page.get_by_test_id('coach')).to_contain_text('Now press Release')
        a.page.get_by_test_id('go').click()
        a.page.get_by_test_id('ask').get_by_role('button', name='Less than 288 J').click()
        expect(lab).to_have_attribute('data-done', 'true', timeout=30000)
        expect(a.page.get_by_test_id('outcome')).to_contain_text('You reached 25% of the target.')
        expect(a.page.get_by_test_id('outcome')).to_contain_text('You predicted this.')
        # The graph opens by itself after the first try.
        expect(a.page.get_by_test_id('value')).to_have_text('72')
    first_run(False)
    a.page.get_by_test_id('go').click()
    a.page.locator('#lab-v').fill('12')
    a.page.get_by_test_id('go').click()
    a.page.get_by_test_id('ask').get_by_role('button', name='About 288 J').click()
    expect(a.page.get_by_test_id('outcome')).to_contain_text('On target.', timeout=30000)
    expect(a.page.get_by_test_id('solve')).to_have_attribute('href', '/solve/kinetic-energy')
    # Without WebGL the page is in 2D already, and the menu has no such button.
    a.page.get_by_test_id('more').click()
    a.page.get_by_role('button', name='2D', exact=True).click() if a.page.get_by_role('button', name='2D', exact=True).count() else None
    expect(a.page.get_by_test_id('view-2d')).to_be_visible()
    a.go('/experiment')
    expect(a.page.get_by_test_id('start-here')).to_contain_text('How fast is the car')
    expect(a.page.get_by_test_id('worlds')).to_contain_text('Reached')
    # An account on the same browser starts with its own record.
    email, _uid = new_user('labs')
    a.login(email, path='/experiment')
    expect(a.page.get_by_test_id('start-here')).to_contain_text('Start here')
    first_run(True)
    a.logout()
    a.go('/experiment')
    expect(a.page.get_by_test_id('worlds')).to_contain_text('Reached')



def solve_with(a, pid, code):
    a.go(f'/solve/{pid}')
    editor = a.page.locator('.cm-content').first
    expect(editor).to_be_visible()
    a.page.wait_for_timeout(800)
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete')
    a.page.keyboard.insert_text(code)
    a.page.get_by_test_id('problem-submit').click()
    expect(a.page.get_by_test_id('problem-result')).to_contain_text('pass', timeout=60000)


@test('T93', 'Try to break my solution: code that passes every test but skips the first window is caught, with a smaller failing case; correct code is not broken, and the page says the cases are rules, not an AI model')
def _(a):
    solve_with(a, 'fastest-athlete', "def fastest_stretch(positions, k):\n    best = 0\n    for i in range(1, len(positions) - k):\n        best = max(best, (positions[i + k] - positions[i]) / k)\n    if len(positions) == k + 1:\n        best = (positions[k] - positions[0]) / k\n    return best\n")
    expect(a.page.get_by_test_id('problem-win')).to_be_visible()
    a.page.get_by_test_id('break-start').click()
    result = a.page.get_by_test_id('break-result')
    expect(result).to_contain_text('Phi found a case where it fails', timeout=60000)
    expect(a.page.get_by_test_id('break-smaller')).to_contain_text('fastest_stretch([0, 50, 50], 1)')
    # The right answer waits until the learner asks for it.
    assert a.page.get_by_test_id('break-told').count() == 0
    a.page.get_by_test_id('break-tell').click()
    expect(result).to_contain_text('The best window is the very first one')
    expect(a.page.get_by_test_id('break-told')).to_contain_text('The right answer is 50')
    expect(result).to_contain_text('not from an AI model')
    solve_with(a, 'fastest-athlete', "def fastest_stretch(positions, k):\n    best = -1\n    for i in range(len(positions) - k):\n        best = max(best, (positions[i + k] - positions[i]) / k)\n    return best\n")
    a.page.get_by_test_id('break-start').click()
    expect(a.page.get_by_test_id('break-result')).to_contain_text('Phi could not break it', timeout=60000)
    assert not a.problems, a.problems


@test('T94', 'Counterfactual replay: after a braking crash, the learner\'s run, deciding 0.5 s earlier and the correct answer share one clock, with outcomes from the checker\'s model')
def _(a):
    solve_with(a, 'latest-brake', "def latest_brake(v, D, a):\n    t = (D - v * v / (2 * a)) / v\n    if t < 0:\n        return -1\n    return t\n")
    a.page.get_by_test_id('counterfactual-open').click()
    box = a.page.get_by_test_id('counterfactual')
    expect(box).to_be_visible()
    out = a.page.get_by_test_id('counterfactual-outcomes')
    expect(out).to_contain_text('Your code: Hits the barrier at 53.9 km/h')
    expect(out).to_contain_text('Decide 0.5 s earlier: Hits the barrier at 28.8 km/h')
    expect(out).to_contain_text('The correct algorithm: Stops exactly at the barrier')
    a.page.get_by_test_id('counterfactual-scrub').fill('1.5')
    expect(a.page.get_by_test_id('counterfactual-variables')).to_contain_text('driving: your code has not decided yet')
    a.page.get_by_role('button', name=re.compile('Last safe decision')).click()
    expect(a.page.get_by_test_id('counterfactual-time')).to_have_text('1.05 s')
    assert not a.problems, a.problems


@test('T95', 'The Journal shows what a learner has shown, idea by idea, only from their own record: nothing at first, then a solved idea and a wrong one with its next step')
def _(a):
    a.go('/review')
    expect(a.page.get_by_test_id('concept-empty')).to_be_visible()
    solve_with(a, 'kinetic-energy', 'def kinetic_energy(m, v):\n    return 0.5 * m * v * v\n')
    solve_with(a, 'latest-brake', "def latest_brake(v, D, a):\n    t = (D - v * v / (2 * a)) / v\n    if t < 0:\n        return -1\n    return t\n")
    a.go('/review')
    expect(a.page.get_by_test_id('concept-squares')).to_have_attribute('data-level', 'alone')
    expect(a.page.get_by_test_id('concept-reaction')).to_have_attribute('data-level', 'trying')
    expect(a.page.get_by_test_id('concept-next-reaction')).to_have_attribute('href', '/solve/latest-brake')
    expect(a.page.get_by_test_id('concept-empty')).to_have_count(0)
    assert not a.problems, a.problems



@test('T96', 'The Last Signal: five searches on one map with Dijkstra and A* marked least; a breadth-first answer is named as such, and a Dijkstra with visit() passes and is drawn')
def _(a):
    a.go('/practice')
    a.page.get_by_test_id('mission-card-rover').click()
    a.page.wait_for_url(re.compile('/mission/last-signal'))
    table = a.page.get_by_test_id('rover-table')
    expect(table).to_contain_text('Dijkstra')
    assert table.inner_text().count('least') == 2, table.inner_text()
    editor = a.page.locator('.cm-content').first
    def code(text):
        editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete'); a.page.keyboard.insert_text(text)
    code("def rover_energy(grid, start, goal):\n    R = len(grid)\n    C = len(grid[0])\n    cost = [[-1] * C for i in range(R)]\n    cost[start[0]][start[1]] = 0\n    queue = [[start[0], start[1]]]\n    i = 0\n    while i < len(queue):\n        r = queue[i][0]\n        c = queue[i][1]\n        i += 1\n        if r == goal[0] and c == goal[1]:\n            return cost[r][c]\n        for d in [[1, 0], [-1, 0], [0, 1], [0, -1]]:\n            x = r + d[0]\n            y = c + d[1]\n            if 0 <= x < R and 0 <= y < C and grid[x][y] > 0 and cost[x][y] < 0:\n                cost[x][y] = cost[r][c] + grid[x][y]\n                queue.append([x, y])\n    return -1\n")
    a.page.get_by_test_id('rover-submit').click()
    expect(a.page.get_by_test_id('rover-lookalike')).to_contain_text('breadth-first search', timeout=60000)
    code("def rover_energy(grid, start, goal):\n    R = len(grid)\n    C = len(grid[0])\n    big = 10 ** 9\n    best = [[big] * C for i in range(R)]\n    done = [[False] * C for i in range(R)]\n    best[start[0]][start[1]] = 0\n    while True:\n        u = []\n        for r in range(R):\n            for c in range(C):\n                if not done[r][c] and best[r][c] < big and (u == [] or best[r][c] < best[u[0]][u[1]]):\n                    u = [r, c]\n        if u == []:\n            return -1\n        r = u[0]\n        c = u[1]\n        done[r][c] = True\n        visit(r, c)\n        if r == goal[0] and c == goal[1]:\n            return best[r][c]\n        for d in [[1, 0], [-1, 0], [0, 1], [0, -1]]:\n            x = r + d[0]\n            y = c + d[1]\n            if 0 <= x < R and 0 <= y < C and grid[x][y] > 0 and best[r][c] + grid[x][y] < best[x][y]:\n                best[x][y] = best[r][c] + grid[x][y]\n")
    a.page.get_by_test_id('rover-submit').click()
    expect(a.page.get_by_test_id('rover-win')).to_be_visible(timeout=60000)
    a.page.get_by_test_id('rover-run').click()
    expect(a.page.get_by_test_id('rover-mine')).to_contain_text('returned 93', timeout=60000)
    expect(a.page.get_by_test_id('rover-mine')).to_contain_text('Your search examined')
    assert not a.problems, a.problems

@test('T97', 'Two students, the same code: the wrong search really runs, the two explanations get different steps with their scores and the keyword pick, a wrong check answer makes Phi try another step, and your own words get a reading')
def _(a):
    a.go('/mission/escape-from-earth?demo=1')
    expect(a.page.get_by_test_id('two-a-diagnosis')).to_be_visible(timeout=90000)
    expect(a.page.get_by_test_id('two-run')).to_contain_text('Checker')
    assert a.page.get_by_test_id('two-a-step').inner_text() != a.page.get_by_test_id('two-b-step').inner_text()
    expect(a.page.get_by_test_id('two-a-diagnosis')).to_contain_text('Keyword matching alone would pick')
    a.page.get_by_test_id('two-a-check').locator('label').nth(1).click()
    expect(a.page.get_by_test_id('two-a-verdict')).to_contain_text('Not yet')
    before = a.page.get_by_test_id('two-a-step').inner_text()
    a.page.get_by_test_id('two-a-another').click()
    assert a.page.get_by_test_id('two-a-step').inner_text() != before
    a.page.get_by_test_id('two-mine').fill('I returned low because the loop had already stopped and low was closer')
    a.page.get_by_test_id('two-ask').click()
    expect(a.page.get_by_test_id('two-you-diagnosis')).to_contain_text('SVM margins')
    assert not a.problems, a.problems


@test('T98', 'Inside your code: a failed braking answer runs again with a line trace beside the replay; stepping moves the line and the variables, and the decision button moves the 3D replay to the returned time')
def _(a):
    a.go('/solve/latest-brake')
    editor = a.page.locator('.cm-content').first
    expect(editor).to_be_visible(); a.page.wait_for_timeout(800)
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete'); a.page.keyboard.insert_text("def latest_brake(v, D, a):\n    t = (D - v * v / (2 * a)) / v\n    if t < 0:\n        return -1\n    return t\n")
    a.page.get_by_test_id('problem-submit').click()
    a.page.get_by_test_id('problem-watch').click()
    expect(a.page.get_by_test_id('brake-trace')).to_be_visible(timeout=60000)
    a.page.get_by_test_id('trace-step').click(); a.page.get_by_test_id('trace-step').click()
    expect(a.page.get_by_test_id('trace-vars')).to_contain_text('1.750')
    expect(a.page.get_by_test_id('trace-maths')).to_contain_text('14.00 m')
    expect(a.page.get_by_test_id('trace-link')).to_contain_text('not something measured')
    seek = a.page.get_by_test_id('trace-seek')
    if seek.count():
        seek.click()
        expect(a.page.get_by_test_id('trace-link')).to_contain_text('Replay at 1.75 s')
    assert not a.problems, a.problems


@test('T99', 'The try challenge is one journey: a bar shows the stage and the minutes left, a solved problem leads straight to the next one, a failed braking answer moves the bar to Repair, and the beginner explainer opens and closes')
def _(a):
    a.go('/try')
    a.page.get_by_test_id('try-start').click()
    bar = a.page.get_by_test_id('journey-bar')
    expect(bar).to_contain_text('0 of 3 solved')
    expect(a.page.get_by_test_id('journey-understand')).to_have_attribute('data-state', 'now')
    a.page.get_by_test_id('explainer-open').click()
    expect(a.page.get_by_test_id('explainer-energy')).to_be_visible(timeout=30000)
    a.page.get_by_test_id('explainer-open').click()
    editor = a.page.locator('.cm-content').first
    a.page.wait_for_timeout(800)
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete'); a.page.keyboard.insert_text("def kinetic_energy(m, v):\n    return 0.5 * m * v * v\n")
    a.page.get_by_test_id('problem-submit').click()
    nxt = a.page.get_by_test_id('problem-next').first
    expect(nxt).to_contain_text('Step 2 of 3', timeout=60000)
    assert a.page.get_by_test_id('problem-first-repair').count() == 0
    expect(a.page.get_by_test_id('problem-saved')).to_contain_text('No account needed')
    nxt.click()
    a.page.wait_for_url(re.compile('latest-brake.*journey=try'))
    editor = a.page.locator('.cm-content').first
    expect(editor).to_be_visible(); a.page.wait_for_timeout(800)
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete'); a.page.keyboard.insert_text("def latest_brake(v, D, a):\n    t = (D - v * v / (2 * a)) / v\n    if t < 0:\n        return -1\n    return t\n")
    a.page.get_by_test_id('problem-submit').click()
    expect(a.page.get_by_test_id('journey-repair')).to_have_attribute('data-state', 'now', timeout=60000)
    assert not a.problems, a.problems


@test('T100', 'The 90-second tour: the real braking problem with a labelled example answer, each step ticked only when done, and nothing written to the visitor\'s record')
def _(a):
    a.go('/solve/latest-brake?journey=demo')  # Linked from the home page's Learn list since the demo page moved, 27 Dec.
    expect(a.page.get_by_test_id('demo-bar')).to_contain_text('Nothing you do on this tour is saved')
    a.page.wait_for_timeout(1500)
    a.page.get_by_test_id('problem-submit').click()
    expect(a.page.get_by_test_id('demo-step-run')).to_have_attribute('data-state', 'done', timeout=60000)
    a.page.get_by_test_id('demo-watch').click()
    expect(a.page.get_by_test_id('demo-step-watch')).to_have_attribute('data-state', 'done')
    a.page.get_by_test_id('trace-step').click()
    expect(a.page.get_by_test_id('demo-step-inspect')).to_have_attribute('data-state', 'done')
    a.page.get_by_test_id('demo-read').click()
    a.page.get_by_test_id('demo-fix').click(); a.page.wait_for_timeout(1000)
    a.page.get_by_test_id('problem-submit').click()
    expect(a.page.get_by_test_id('demo-step-repair')).to_have_attribute('data-state', 'done', timeout=60000)
    a.page.get_by_test_id('break-start').click()
    expect(a.page.get_by_test_id('demo-step-challenge')).to_have_attribute('data-state', 'done')
    expect(a.page.get_by_test_id('demo-rover')).to_be_visible()
    stored = a.page.evaluate("Object.keys(localStorage).filter(k => k.startsWith('phycode-problems'))")
    assert stored == [], stored
    assert not a.problems, a.problems


@test('T101', 'Return journey: after a braking mistake is repaired, the Journal tells the story and offers the wet road and the 1,000 cars, each solved with its own tests')
def _(a):
    a.go('/review')
    expect(a.page.get_by_test_id('concept-sunflower')).to_be_visible()
    assert a.page.get_by_test_id('return-journey').count() == 0
    a.go('/solve/latest-brake')
    editor = a.page.locator('.cm-content').first
    expect(editor).to_be_visible(); a.page.wait_for_timeout(800)
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete'); a.page.keyboard.insert_text("def latest_brake(v, D, a):\n    t = (D - v * v / (2 * a)) / v\n    if t < 0:\n        return -1\n    return t\n")
    a.page.get_by_test_id('problem-submit').click()
    expect(a.page.get_by_test_id('problem-result')).to_contain_text('pass', timeout=60000)
    solve_with(a, 'latest-brake', "def latest_brake(v, D, a):\n    t = (D - v * v / (2 * a)) / v - 0.7\n    if t < 0:\n        return -1\n    return t\n")
    expect(a.page.get_by_test_id('problem-win')).to_be_visible()
    expect(a.page.get_by_test_id('problem-first-repair')).to_contain_text('first scientific algorithm')
    expect(a.page.get_by_test_id('problem-saved')).to_contain_text('saved on this device')
    a.page.wait_for_timeout(1200)
    a.go('/review')
    story = a.page.get_by_test_id('return-journey')
    expect(story).to_contain_text('53.9 km/h')
    expect(story).to_contain_text('attempt 2')
    expect(a.page.get_by_test_id('seed-reaction')).to_have_attribute('data-level', re.compile('alone|helped|trying'))
    solve_with(a, 'wet-road', "def latest_brake_wet(v, D, a, grip):\n    t = (D - v * v / (2 * a * grip)) / v - 0.7\n    if t < 0:\n        return -1\n    return t\n")
    expect(a.page.get_by_test_id('problem-win')).to_be_visible()
    solve_with(a, 'thousand-cars', "def first_unsafe(speeds, D, a):\n    for i in range(len(speeds)):\n        v = speeds[i]\n        if v * 0.7 + v * v / (2 * a) > D:\n            return i\n    return -1\n")
    expect(a.page.get_by_test_id('problem-win')).to_be_visible()
    a.page.wait_for_timeout(1200)
    a.go('/review')
    expect(a.page.get_by_test_id('return-wet-road')).to_have_attribute('data-state', 'done')
    expect(a.page.get_by_test_id('return-thousand-cars')).to_have_attribute('data-state', 'done')
    assert not a.problems, a.problems



@test('T120', 'Phi answers "Why did this happen?" from the crash on screen, with its numbers, and rewinds to the last safe decision')
def _(a):
    solve_with(a, 'latest-brake', "def latest_brake(v, D, a):\n    t = (D - v * v / (2 * a)) / v\n    if t < 0:\n        return -1\n    return t\n")
    a.page.get_by_test_id('solve-phi').click()
    tell(a, 'Why did this happen?')
    answer = last(a)
    expect(answer).to_contain_text('0.7 seconds later than the latest safe decision')
    expect(answer).to_contain_text('another 14 metres')
    answer.get_by_role('button', name='Rewind to that moment').click()
    expect(a.page.get_by_test_id('counterfactual-time')).to_have_text('1.05 s')
    assert not a.problems, a.problems



@test('T122', 'My discoveries: the Journal tells what was predicted and what the run showed, offers to carry on an unfinished investigation, brings the follow-up back when due, and counts solving it as a review')
def _(a):
    a.go('/review')
    expect(a.page.get_by_test_id('discoveries')).to_have_count(0)
    # Test records written straight into this test browser, as an investigation page would save them.
    day = 24 * 3600 * 1000
    a.page.evaluate("""day => {
        const now = Date.now();
        localStorage.setItem('phycode-discoveries-v1:guest', JSON.stringify({
          'stop-the-car': { id: 'stop-the-car', title: 'Can you stop before the barrier?', href: '/learn/lesson/braking', started: now - 3 * day, updated: now - 2 * day,
            prediction: { said: 'that braking after 2 seconds was safe', right: false }, observed: 'braking after 2 seconds, the car hit the barrier at 62.8 km/h',
            principle: 'Stopping distance is the distance covered while waiting and reacting plus v² / (2a)', mistake: { what: 'forgot the reaction time', fixed: 'def latest_brake(v, D, a): ...' },
            hints: 1, solution: false, transfer: { right: true, alone: true, at: now - 2 * day }, finished: now - 2 * day, next: 'wet-road', reviews: [] },
          'escape-earth': { id: 'escape-earth', title: 'Escape Earth in 10 launches', href: '/learn/lesson/binary-search', started: now - 1000, updated: now - 1000,
            prediction: { said: 'a first launch at 8 km/s', right: false }, hints: 0, solution: false, reviews: [] },
        }));
    }""", day)
    a.page.reload()
    found = a.page.get_by_test_id('discoveries')
    car = found.locator('[data-testid=discovery][data-id=stop-the-car]')
    expect(car).to_contain_text('You predicted that braking after 2 seconds was safe. Your experiment showed something else: braking after 2 seconds, the car hit the barrier at 62.8 km/h.')
    expect(car).to_contain_text('Your first code forgot the reaction time. You repaired it.')
    expect(car).to_contain_text('You used 1 hint. You solved the new situation on your own.')
    expect(found.get_by_test_id('discovery-counts')).to_contain_text('1 investigated')
    # The map of ideas takes the same evidence, as one plain line, never a percentage.
    expect(a.page.get_by_test_id('concept-reaction')).to_contain_text('Can you stop before the barrier?: finished with hints; your experiment overturned your prediction; you repaired your code; you solved the new situation on your own.')
    expect(a.page.get_by_test_id('concept-reaction')).to_have_attribute('data-level', 'helped')
    expect(a.page.get_by_test_id('concept-binary-search')).to_contain_text('Escape Earth in 10 launches: started, not finished yet.')
    expect(found.get_by_test_id('discovery-counts')).to_contain_text('1 challenge waiting today')
    expect(found.locator('[data-id=escape-earth]').get_by_test_id('discovery-resume')).to_have_attribute('href', '/learn/lesson/binary-search')
    car.get_by_test_id('discovery-next').click()
    a.page.wait_for_url('**/solve/wet-road')
    solve_with(a, 'wet-road', "def latest_brake_wet(v, D, a, grip):\n    t = (D - v * v / (2 * a * grip)) / v - 0.7\n    if t < 0:\n        return -1\n    return t\n")
    a.go('/review')
    car = a.page.locator('[data-testid=discovery][data-id=stop-the-car]')
    expect(car.get_by_test_id('discovery-later')).to_contain_text('the same barrier on a wet road')
    expect(car).to_contain_text('Came back 1 of 4 times without help.')
    # A tester on a borrowed computer can remove everything PhyCode kept in this browser.
    a.page.get_by_test_id('forget-browser-open').click()
    a.page.get_by_test_id('forget-browser-yes').click()
    expect(a.page.get_by_test_id('discoveries')).to_have_count(0)
    assert a.page.evaluate("Object.keys(localStorage).filter(k => k.startsWith('phycode-')).length") == 0
    assert not a.problems, a.problems



@test('T123', 'Start here on the home page (and the old /demo address): Break my algorithm, Escape Earth with its trained-AI link, and the rover rescue, plus the braking tour, each working without an account')
def _(a):
    # /demo became the start-here section of the home page on 27 Dec; the old address leads there.
    a.go('/demo')
    a.page.wait_for_url('**/#start')
    expect(a.page.locator('#start-title')).to_have_text('What happens when your code meets physics?')
    expect(a.page.get_by_test_id('demo-ways').locator('li')).to_have_count(3)
    expect(a.page.get_by_test_id('demo-way-investigate')).to_contain_text('Break my algorithm')
    expect(a.page.get_by_test_id('start-trained-ai')).to_have_attribute('href', '/mission/escape-from-earth?demo=1')
    a.page.get_by_test_id('demo-go-rover').click()
    a.page.get_by_test_id('rover-drive').click()
    expect(a.page.get_by_test_id('rover-phi')).to_contain_text('saved 33 energy units', timeout=15000)
    for testid, url, ready in (('demo-go-escape', '**/investigate/escape-earth', 'h1'), ('demo-go-investigate', '**/phi-investigates', 'h1'),
                               ('start-trained-ai', '**/mission/escape-from-earth?demo=1', '[data-testid=two-mine]')):
        a.go('/demo')
        a.page.get_by_test_id(testid).click()
        a.page.wait_for_url(url)
        expect(a.page.locator(ready).first).to_be_visible(timeout=30000)
    a.go('/')
    a.page.get_by_role('link', name='90-second braking tour').click()
    expect(a.page.get_by_test_id('demo-bar')).to_be_visible()
    assert not a.problems, a.problems


@test('T124', 'Misconception Detective: 0.5 * m * v shows what the code believes, a table where only the speed changes and Phi asks for the relationship; the mistake is told only on request, and the repair leads to a new challenge')
def _(a):
    def submit(code):
        editor = a.page.locator('.cm-content').first
        expect(editor).to_be_visible(); a.page.wait_for_timeout(800)
        editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete')
        a.page.keyboard.insert_text(code)
        a.page.get_by_test_id('problem-submit').click()
    a.go('/solve/kinetic-energy')
    submit('def kinetic_energy(m, v):\n    return 0.5 * m * v\n')
    expect(a.page.get_by_test_id('detective-belief')).to_contain_text('doubling the speed doubles the energy', timeout=60000)
    for cell in ('5,000 J', '10,000 J', '50,000 J', '200,000 J'):
        expect(a.page.get_by_test_id('detective-cases')).to_contain_text(cell)
    for cell in ('5,000 J', '50,000 J', '200,000 J', '450,000 J'):
        expect(a.page.get_by_test_id('detective-table')).to_contain_text(cell)
    expect(a.page.get_by_test_id('detective-ask')).to_contain_text('only one input changes')
    assert a.page.get_by_test_id('detective-question').count() == 0
    a.page.get_by_test_id('detective-choice').filter(has_text='It doubles').click()
    expect(a.page.get_by_test_id('detective-said')).to_contain_text('Look again')
    a.page.get_by_test_id('detective-choice').filter(has_text='four times').click()
    expect(a.page.get_by_test_id('detective-said')).to_contain_text('Yes')
    a.page.get_by_test_id('detective-reveal').click()
    expect(a.page.get_by_test_id('detective-meant').last).to_have_text('None of these')
    a.page.get_by_test_id('detective-meant').first.click()
    expect(a.page.get_by_test_id('detective-meant-said')).to_contain_text('instead of squared')
    submit('def kinetic_energy(m, v):\n    return 0.5 * m * v ** 2 + 7\n')
    expect(a.page.get_by_test_id('detective')).to_contain_text('Phi will not guess', timeout=60000)
    assert a.page.get_by_test_id('detective-reveal').count() == 0
    submit('def kinetic_energy(m, v):\n    return 0.5 * m * v ** 2\n')
    expect(a.page.get_by_test_id('problem-win')).to_be_visible(timeout=60000)
    assert a.page.get_by_test_id('detective').count() == 0
    expect(a.page.get_by_test_id('problem-recommend')).to_be_visible()
    expect(a.page.get_by_test_id('new-question')).to_contain_text('A spacecraft becomes three times as fast')
    a.page.get_by_test_id('new-question-option').filter(has_text='9 times').click()
    expect(a.page.get_by_test_id('new-question-said')).to_contain_text('3 × 3 = 9')
    a.go('/review')
    expect(a.page.get_by_test_id('mistake-remembered')).to_contain_text('doubling the speed doubles the energy')
    expect(a.page.get_by_test_id('mistake-remembered')).to_contain_text('right on the first try: 9 times as large')
    assert not a.problems, a.problems


@test('T125', 'Break My Algorithm: a hidden limit in code that passes every test is found as the smallest case, Phi says from where it fails only when asked, and the repair is checked against that case')
def _(a):
    solve_with(a, 'kinetic-energy', 'def kinetic_energy(m, v):\n    if v > 60 and m < 1000:\n        v = 60\n    return 0.5 * m * v * v\n')
    a.page.get_by_test_id('break-start').click()
    expect(a.page.get_by_test_id('break-smaller')).to_contain_text('kinetic_energy(1, 61)', timeout=60000)
    expect(a.page.get_by_test_id('break-result')).to_contain_text('Can you explain why?')
    assert a.page.get_by_test_id('break-told').count() == 0
    a.page.get_by_test_id('break-tell').click()
    expect(a.page.get_by_test_id('break-told')).to_contain_text('at every v Phi tried from about 60 to 100')
    editor = a.page.locator('.cm-content').first
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete')
    a.page.keyboard.insert_text('def kinetic_energy(m, v):\n    return 0.5 * m * v * v\n')
    a.page.get_by_test_id('problem-submit').click()
    expect(a.page.get_by_test_id('break-start')).to_be_visible(timeout=60000)
    a.page.get_by_test_id('break-start').click()
    expect(a.page.get_by_test_id('break-survived')).to_contain_text('kinetic_energy(1, 61)', timeout=60000)
    assert not a.problems, a.problems


@test('T128', 'The research page: six parts, a diagram that opens, both test results side by side, real failures, and volunteer results marked as pending')
def _(a):
    a.go('/research')
    expect(a.page.get_by_role('heading', level=2)).to_have_count(6)
    a.page.get_by_test_id('research-box-choose').click()
    expect(a.page.get_by_test_id('research-box-text')).to_contain_text('not a trained model')
    expect(a.page.get_by_test_id('research-seven').locator('tbody tr')).to_have_count(7)
    expect(a.page.get_by_test_id('research-tests')).to_contain_text('83 of 103')
    expect(a.page.get_by_test_id('research-tests')).to_contain_text('15 of 34')
    expect(a.page.get_by_test_id('research-failures').locator('li')).to_have_count(3)
    people = a.page.get_by_test_id('research-people')
    assert people.get_by_text('Pending').count() == 12, 'a volunteer result is shown before the sessions were run'
    assert not a.problems, a.problems


@test('T126', 'How Phi investigates: three wrong programs give a next step, a question about units with the answers a learner can pick, and an honest "not known"; a right program is not accused')
def _(a):
    a.go('/phi-investigates')
    page = a.page
    page.get_by_test_id('case-cause').click()
    page.get_by_test_id('case-run').click()
    expect(page.get_by_test_id('detective-next')).to_have_attribute('data-move', 'scale', timeout=60000)
    page.get_by_test_id('case-question').click()
    page.get_by_test_id('case-run').click()
    expect(page.get_by_test_id('detective-question')).to_contain_text('1,000 times smaller', timeout=60000)
    page.get_by_test_id('detective-meant').filter(has_text='kilojoules').click()
    expect(page.get_by_test_id('detective-meant-said')).to_contain_text('That fits your numbers')
    page.get_by_test_id('detective-steps').locator('summary').click()
    expect(page.get_by_test_id('detective-steps').locator('li').first).to_contain_text('causes ruled out')
    page.get_by_test_id('case-unknown').click()
    page.get_by_test_id('case-run').click()
    expect(page.get_by_test_id('detective')).to_contain_text('Phi will not guess', timeout=60000)
    assert page.get_by_test_id('detective-question').count() == 0
    page.get_by_test_id('case-cause').click()
    page.get_by_test_id('case-code').fill('def kinetic_energy(m, v):\n    p = m * v\n    return p * p / (m + m)\n')
    page.get_by_test_id('case-run').click()
    expect(page.get_by_test_id('detective-quiet')).to_be_visible(timeout=60000)
    assert not a.problems, a.problems


@test('T127', 'Break my algorithm from /demo: a labelled example passes every test, Phi breaks it at the smallest case, the repair survives a second attempt, and nothing is saved')
def _(a):
    a.go('/solve/kinetic-energy?journey=demo')  # The /demo link to it went when the demo page moved, 27 Dec.
    bar = a.page.get_by_test_id('demo-bar')
    expect(bar).to_contain_text('Nothing you do on this tour is saved')
    expect(a.page.locator('.cm-content').first).to_contain_text('hides a limit', timeout=30000)
    a.page.get_by_test_id('problem-submit').click()
    expect(a.page.get_by_test_id('demo-step-run')).to_have_attribute('data-state', 'done', timeout=60000)
    a.page.get_by_test_id('break-start').click()
    expect(a.page.get_by_test_id('break-smaller')).to_contain_text('kinetic_energy(1, 61)', timeout=60000)
    expect(a.page.get_by_test_id('demo-step-broken')).to_have_attribute('data-state', 'done')
    expect(a.page.get_by_test_id('demo-step-held')).to_have_attribute('data-state', 'now')
    a.page.get_by_test_id('demo-fix').click()
    expect(a.page.locator('.cm-content').first).to_contain_text('The hidden limit is gone')
    a.page.get_by_test_id('problem-submit').click()
    expect(a.page.get_by_test_id('break-start')).to_be_visible(timeout=60000)
    a.page.get_by_test_id('break-start').click()
    expect(a.page.get_by_test_id('demo-step-held')).to_have_attribute('data-state', 'done', timeout=60000)
    keys = a.page.evaluate("Object.keys(localStorage).filter(k => k.startsWith('phycode-problems'))")
    stored = [a.page.evaluate(f"localStorage.getItem({k!r})") for k in keys]
    assert not any('kinetic-energy' in (v or '') for v in stored), stored
    assert not a.problems, a.problems


@test('T129', 'Today in the Journal: a newcomer is offered only a first investigation; a returning learner gets carry on, come back to a due idea and something new, each with the reason from their own record, and seeds that show what they did')
def _(a):
    a.go('/review')
    today = a.page.get_by_test_id('today')
    expect(today.get_by_test_id('today-item')).to_have_count(1)
    expect(today.get_by_test_id('today-item')).to_have_attribute('data-kind', 'new')
    expect(today.get_by_test_id('today-go')).to_have_attribute('href', '/investigate/escape-earth')
    expect(today.locator('[data-testid=seed][data-state=unexplored]')).to_have_count(3)
    # Test records written straight into this test browser, as the investigation pages would save them.
    day = 24 * 3600 * 1000
    a.page.evaluate("""day => {
        const now = Date.now();
        localStorage.setItem('phycode-discoveries-v1:guest', JSON.stringify({
          'stop-the-car': { id: 'stop-the-car', title: 'Can you stop before the barrier?', href: '/investigate/stop-the-car', started: now - 3 * day, updated: now - 3 * day,
            mistake: { what: 'left out the 0.7 s reaction', fixed: 'def latest_brake(v, D, a): ...' }, hints: 0, solution: false, finished: now - 3 * day, next: 'wet-road', reviews: [] },
          'escape-earth': { id: 'escape-earth', title: 'Escape Earth in 10 launches', href: '/investigate/escape-earth', started: now - day, updated: now - day,
            prediction: { said: '8 km/s would be just enough to escape', right: false }, hints: 0, solution: false, reviews: [] },
        }));
    }""", day)
    a.page.reload()
    items = today.get_by_test_id('today-item')
    expect(items).to_have_count(3)
    assert [items.nth(i).get_attribute('data-kind') for i in range(3)] == ['resume', 'revisit', 'new']
    expect(items.nth(0)).to_contain_text('You started this yesterday and stopped before the end. You predicted 8 km/s would be just enough to escape')
    expect(items.nth(1).get_by_test_id('today-go')).to_have_attribute('href', '/solve/wet-road?fresh=1')
    expect(items.nth(1)).to_contain_text('left out the 0.7 s reaction, and you repaired it')
    expect(items.nth(2).get_by_test_id('today-go')).to_have_attribute('href', '/investigate/car-and-truck')
    expect(today.locator('[data-testid=seed][data-id=escape-earth]')).to_have_attribute('data-state', 'attempted')
    expect(today.locator('[data-testid=seed][data-id=stop-the-car]')).to_have_attribute('data-state', 'due')
    today.locator('[data-testid=seed][data-id=stop-the-car]').click()
    expect(today.get_by_test_id('seed-story')).to_contain_text('Your first code left out the 0.7 s reaction. You repaired it.')
    assert not a.problems, a.problems



@test('T130', 'What your record shows: solved on your own, with help, mistakes that came back, remembered later and used somewhere new are kept apart, with no scores, and the next investigation comes with its reason')
def _(a):
    a.go('/review')
    record = a.page.get_by_test_id('record')
    expect(record.get_by_test_id('record-none')).to_be_visible()
    expect(record.get_by_test_id('record-next-go')).to_have_attribute('href', '/investigate/escape-earth')
    day = 24 * 3600 * 1000
    # Test records written straight into this test browser, as the problem and investigation pages would save them.
    a.page.evaluate("""day => {
        const now = Date.now();
        localStorage.setItem('phycode-problems-v1:guest', JSON.stringify({
          solved: ['latest-brake', 'kinetic-energy'], code: {}, tries: { 'latest-brake': 4, 'kinetic-energy': 1 }, helped: { 'kinetic-energy': true },
          mistakes: { 'latest-brake': { id: 'latest-brake', at: now - 6 * day, what: 'The car hit the barrier.', cause: null, tries: 4, repairedAt: now - 6 * day,
            reviews: [{ at: now - 4 * day, alone: true }] } },
        }));
        localStorage.setItem('phycode-discoveries-v1:guest', JSON.stringify({
          'escape-earth': { id: 'escape-earth', title: 'Escape Earth in 10 launches', href: '/investigate/escape-earth', started: now - 2 * day, updated: now - 2 * day,
            hints: 0, solution: false, finished: now - 2 * day, transfer: { right: true, alone: true, at: now - 2 * day }, reviews: [] },
        }));
    }""", day)
    a.page.reload()
    count = lambda kind: record.locator(f'[data-testid=record-kind][data-kind={kind}]').get_attribute('data-count')
    expect(record.locator('[data-testid=record-kind][data-kind=alone]')).to_contain_text('finished without a hint')
    assert [count(k) for k in ('alone', 'helped', 'repeated', 'recall', 'transfer')] == ['2', '1', '1', '1', '1'], [count(k) for k in ('alone', 'helped', 'repeated', 'recall', 'transfer')]
    expect(record.locator('[data-testid=record-kind][data-kind=repeated]')).to_contain_text('wrong 3 times before the repair')
    expect(record.locator('[data-testid=record-kind][data-kind=recall]')).to_contain_text('2 days after the repair')
    expect(record.get_by_test_id('record-next-go')).to_have_attribute('href', '/investigate/stop-the-car')
    expect(record.get_by_test_id('record-next-why')).to_contain_text('came back')
    text = record.inner_text()
    assert not re.search(r'%|mastery|score:|points|streak', text, re.I), text
    assert not a.problems, a.problems


@test('T131', 'Films: a poster until play, so no film loads first; captions; a transcript whose times jump the film; the smaller file on a phone; and the place you stopped, kept in this browser')
def _(a):
    a.go('/films')
    player = a.page.get_by_test_id('film-player').first
    expect(player.get_by_test_id('film-player-start')).to_be_visible()
    expect(a.page.locator('video')).to_have_count(0)
    assert not [u for m, u in a.requests if u.endswith('.mp4')], 'a film was downloaded before play'
    name = player.get_attribute('data-film')
    a.page.evaluate("name => localStorage.setItem('phycode-film-at-v1:' + name, '40')", name)
    player.get_by_test_id('film-player-start').click()
    video = player.get_by_test_id('film-player-video')
    expect(video).to_have_attribute('src', re.compile(r'/films/.+/(film|phone)\.mp4$'))
    expect(video.locator('track[kind=captions]')).to_have_count(1)
    expect(player.get_by_test_id('film-player-resumed')).to_contain_text('Carrying on from 0:40')
    small = player.get_by_test_id('film-player-small')
    if small.count():
        before = video.get_attribute('src')
        small.click()
        expect(player.get_by_test_id('film-player-video')).not_to_have_attribute('src', before)
    transcript = player.get_by_test_id('film-player-transcript')
    if transcript.count():
        transcript.locator('summary').click()
        expect(transcript.get_by_role('button', name=re.compile('Play from'))).not_to_have_count(0)
    assert not [p for p in a.problems if 'mp4' not in p and 'media' not in p.lower()], a.problems


def open_phi(a):
    """Opens the one Phi panel with its keyboard shortcut, which every page has."""
    if not a.page.get_by_role('complementary', name='Phi').count(): a.page.keyboard.press('Alt+Shift+P')
    expect(a.page.get_by_role('complementary', name='Phi')).to_have_count(1)


@test('T133', 'Phi at 320, 390, 768 and 1366 px: one panel after two quick clicks, nothing wider than the screen, Escape gives the focus back, and still works when its pictures fail to load or motion is reduced')
def _(a):
    a.page.route('**/quill/**', lambda route: route.abort())  # Phi's pictures fail to load.
    a.page.emulate_media(reduced_motion='reduce')
    for width in (320, 390, 768, 1366):
        a.page.set_viewport_size({'width': width, 'height': 800 if width > 400 else 740})
        for path in ('/', '/experiment/gravity', '/practice/debug'):
            a.go(path)
            opener = a.page.get_by_role('button', name=re.compile('^Open Phi'))
            if opener.count() and opener.first.is_visible():
                opener.first.dblclick()  # Two quick clicks never make a second Phi.
            else:
                a.page.keyboard.press('Alt+Shift+P'); a.page.keyboard.press('Alt+Shift+P')
            a.page.wait_for_timeout(400)
            assert a.page.get_by_role('complementary', name='Phi').count() <= 1
            if not a.page.get_by_role('complementary', name='Phi').count(): a.page.keyboard.press('Alt+Shift+P')
            expect(a.page.get_by_role('complementary', name='Phi')).to_have_count(1)
            wide = a.page.evaluate("() => document.documentElement.scrollWidth - innerWidth")
            assert wide <= 0, f'{path} at {width} px is {wide} px too wide with Phi open'
            tell(a, 'what is gravity')
            expect(last(a)).to_contain_text('ravity')
            running = a.page.evaluate("() => document.getAnimations().filter(x => x.effect && x.effect.target && x.effect.target.closest && x.effect.target.closest('.phi') && x.playState === 'running').length")
            assert running == 0, f'{running} animations run in Phi with reduced motion on {path}'
            a.page.keyboard.press('Escape')
            expect(a.page.get_by_role('complementary', name='Phi')).to_have_count(0)
            assert a.page.evaluate("() => document.activeElement && document.activeElement !== document.body"), f'focus lost on {path} at {width} px'
    left = [p for p in a.problems if '/quill/' not in p]  # The pictures were refused on purpose.
    assert not left, left


@test('T134', 'Changing the language changes the words of the next answer')
def _(a):
    a.go('/experiment/gravity')
    open_phi(a)
    tell(a, 'what is gravity')
    before = last(a).inner_text()
    assert not re.search('[\u0980-\u09FF]', before), before
    a.go('/phi')
    a.page.get_by_role('radio', name='বাংলা', exact=True).check()
    a.go('/experiment/gravity')
    open_phi(a)
    tell(a, 'what is gravity')
    expect(last(a)).to_contain_text(re.compile('[\u0980-\u09FF]'))
    a.go('/phi')
    a.page.get_by_role('radio', name='English', exact=True).check()


@test('T135', 'A guest can reach the rover map without an account, and a code draft survives opening Phi, leaving and coming back')
def _(a):
    a.go('/mission/last-signal')
    expect(a.page.get_by_test_id('auth-form')).to_have_count(0)
    assert '/login' not in a.page.url and '/auth' not in a.page.url, a.page.url
    expect(a.page.locator('canvas, svg').first).to_be_visible()
    a.go('/solve/latest-brake')
    editor = a.page.locator('.cm-content').first
    expect(editor).to_be_visible(); a.page.wait_for_timeout(800)
    editor.click(); a.page.keyboard.press('Control+A'); a.page.keyboard.press('Delete')
    a.page.keyboard.insert_text("def latest_brake(v, D, a):\n    # my unfinished draft\n    return -1\n")
    open_phi(a)
    tell(a, 'what is reaction time')
    a.page.keyboard.press('Escape')
    a.page.wait_for_timeout(1200)
    a.go('/experiment/gravity')
    a.go('/solve/latest-brake')
    expect(a.page.locator('.cm-content').first).to_contain_text('my unfinished draft', timeout=15000)
    assert not a.problems, a.problems


@test('T136', 'Play with Phi: the greeting offers three choices, the spark moves by keyboard and buttons, a cancelled drag leaves nothing stuck, the page still scrolls, and playing sends no request and changes no work')
def _(a):
    sent = []
    a.page.on('request', lambda r: sent.append(r.url) if r.method != 'GET' else None)
    a.go('/')
    before = a.page.evaluate("() => Object.keys(localStorage).filter(k => /problems|mission|learn/.test(k)).map(k => k + '=' + localStorage.getItem(k)).sort().join('|')")
    open_phi(a)
    expect(phi(a).get_by_test_id('phi-greeting')).to_contain_text(re.compile("Hi, I.m Phi. Want to ask something or play for a minute\\?"))
    for tid, name in (('phi-ask-page', 'Ask about this page'), ('phi-play', 'Play with Phi'), ('phi-surprise', 'Surprise me')):
        expect(phi(a).get_by_test_id(tid)).to_contain_text(name)
    if os.environ.get('NEXT_PUBLIC_PHI_ALIVE') == '1':
        # With the living Phi, playing on the home page opens Phi itself; the spark game is on the working pages.
        phi(a).get_by_test_id('phi-play').click()
        expect(a.page.get_by_test_id('phi-stage-live')).to_be_attached()  # Its parts are fixed to the screen, so the box itself has no size.
        expect(a.page.get_by_test_id('phi-jump')).to_be_visible()
        a.page.get_by_test_id('phi-away').click()
        a.go('/experiment/gravity')
        before = a.page.evaluate("() => Object.keys(localStorage).filter(k => /problems|mission|learn/.test(k)).map(k => k + '=' + localStorage.getItem(k)).sort().join('|')")
        open_phi(a)
    sent.clear()  # Only what playing itself sends counts.
    phi(a).get_by_test_id('phi-play').click()
    stage = a.page.get_by_test_id('phi-stage')
    expect(stage).to_be_visible()
    spark = a.page.get_by_test_id('phi-spark')
    expect(spark).to_have_accessible_name(re.compile('Golden spark'))
    start = spark.bounding_box()
    spark.focus()
    for _ in range(4): a.page.keyboard.press('ArrowRight')
    a.page.get_by_test_id('phi-up').click()
    a.page.wait_for_timeout(500)
    moved = spark.bounding_box()
    assert (moved['x'], moved['y']) != (start['x'], start['y']), 'the spark did not move by keyboard and buttons'
    # A drag that the browser cancels must not leave the pointer captured.
    box = spark.bounding_box()
    a.page.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
    a.page.mouse.down()
    a.page.mouse.move(box['x'] + 40, box['y'] + 10, steps=4)
    spark.dispatch_event('pointercancel')
    a.page.mouse.up()
    a.page.get_by_test_id('phi-fly').click()
    for tid in ('phi-throw', 'phi-again', 'phi-back'):
        expect(a.page.get_by_test_id(tid)).to_be_visible(timeout=10000)
    # The page outside the stage still scrolls.
    a.page.evaluate("() => window.scrollTo(0, 0)")
    a.page.mouse.move(40, 400)
    a.page.mouse.wheel(0, 600)
    a.page.wait_for_timeout(400)
    assert a.page.evaluate("() => window.scrollY") > 0, 'the page no longer scrolls while playing'
    a.page.get_by_test_id('phi-again').click()
    expect(stage).to_be_visible()
    a.page.get_by_test_id('phi-fly').click()
    a.page.get_by_test_id('phi-back').click()
    expect(phi(a).get_by_label('Your question or explanation')).to_be_visible()
    after = a.page.evaluate("() => Object.keys(localStorage).filter(k => /problems|mission|learn/.test(k)).map(k => k + '=' + localStorage.getItem(k)).sort().join('|')")
    assert before == after, 'playing changed saved work'
    paid = [u for u in sent if re.search(r'/api/(phi|ai|judge0)|submit|firestore.googleapis|:commit', u)]
    assert not paid, paid
    assert not a.problems, a.problems


@test('T137', 'A real throw from the play stage opens the projectile laboratory, and Back to where you were returns; with reduced motion the line is shown at once without flight')
def _(a):
    a.page.emulate_media(reduced_motion='reduce')
    a.go('/experiment/gravity')
    open_phi(a)
    phi(a).get_by_test_id('phi-play').click()
    a.page.get_by_test_id('phi-fly').click()
    expect(a.page.get_by_test_id('phi-throw')).to_be_visible(timeout=3000)
    running = a.page.evaluate("() => document.getAnimations().filter(x => x.effect && x.effect.target && x.effect.target.closest && x.effect.target.closest('[data-testid=phi-stage]') && x.playState === 'running').length")
    assert running == 0, f'{running} animations in the play stage with reduced motion'
    a.page.get_by_test_id('phi-throw').click()
    a.page.wait_for_url('**/experiment/projectile')
    a.page.get_by_test_id('phi-return').click()
    a.page.wait_for_url('**/experiment/gravity')
    assert not a.problems, a.problems


@test('T138', 'During an unanswered test question Phi offers no play, no surprise and no voice')
def _(a):
    a.go('/learn/fluids/buoyancy#review')
    open_phi(a)
    for tid in ('phi-play', 'phi-surprise', 'phi-voice-switch', 'phi-stage'):
        expect(a.page.get_by_test_id(tid)).to_have_count(0)


@test('T139', 'Phi\'s voice is off until it is turned on, and Stop silences it at once')
def _(a):
    a.go('/experiment/gravity')
    a.page.wait_for_timeout(800)
    open_phi(a)
    switch = a.page.get_by_test_id('phi-voice-switch')
    expect(switch).to_have_attribute('aria-pressed', 'false')
    switch.click()
    expect(switch).to_have_attribute('aria-pressed', 'true')
    tell(a, 'what is gravity')
    stop = a.page.get_by_test_id('phi-voice-stop')
    if stop.count():
        stop.click()
        expect(stop).to_have_count(0)
    switch.click()
    expect(switch).to_have_attribute('aria-pressed', 'false')
    playing = a.page.evaluate("() => [...document.querySelectorAll('audio')].some(x => !x.paused) || (window.speechSynthesis && speechSynthesis.speaking)")
    assert not playing, 'sound still plays after Stop and turning the voice off'


@test('T140', 'Home: the rover comparison shows the two routes the searches really find, and every group of links leads somewhere')
def _(a):
    a.go('/')
    box = a.page.get_by_test_id('rover-compare')
    box.scroll_into_view_if_needed()
    expect(box.get_by_test_id('rover-numbers')).to_contain_text('36 moves, 126 energy')
    expect(box.get_by_test_id('rover-numbers')).to_contain_text('38 moves, 93 energy')
    expect(box.get_by_test_id('rover-saved')).to_have_text('2 extra moves save 33 energy (26.2%).')
    expect(box.get_by_role('img')).to_have_accessible_name(re.compile('36 moves and 126 energy.*38 moves and 93 energy'))
    expect(box.get_by_test_id('rover-left-dijkstra')).to_contain_text('Battery left: 126 of 126')
    box.get_by_test_id('rover-drive').click()
    expect(box.get_by_test_id('rover-phi')).to_contain_text('saved 33 energy units', timeout=20000)
    expect(box.get_by_test_id('rover-left-bfs')).to_contain_text('Battery left: 0 of 126')
    expect(box.get_by_test_id('rover-left-dijkstra')).to_contain_text('Battery left: 33 of 126')
    hrefs = a.page.get_by_test_id('intents').get_by_role('link').evaluate_all('ls => ls.map(l => l.getAttribute("href"))')
    for href in hrefs:
        assert a.page.request.get(URL + href.split('#')[0]).status == 200, href
    assert not a.problems, a.problems


@test('T141', 'Every page answers with the plain safety headers, and the old sample address that named a person is gone')
def _(a):
    response = a.context.request.get(URL + '/')
    for name, value in (('x-content-type-options', 'nosniff'), ('x-frame-options', 'SAMEORIGIN'), ('referrer-policy', 'strict-origin-when-cross-origin')):
        assert response.headers.get(name) == value, (name, response.headers.get(name))
    assert 'microphone=()' in response.headers.get('permissions-policy', '')
    assert 'x-powered-by' not in response.headers
    assert a.context.request.get(URL + '/api/hello').status == 404


@test('T142', 'With browser storage switched off or full, the main pages still open and work without page errors')
def _(a):
    a.context.add_init_script("""
      for (const name of ['localStorage', 'sessionStorage']) {
        const broken = { getItem() { throw new DOMException('blocked', 'SecurityError') }, setItem() { throw new DOMException('full', 'QuotaExceededError') },
                         removeItem() { throw new DOMException('blocked', 'SecurityError') }, key() { return null }, clear() {}, length: 0 };
        try { Object.defineProperty(window, name, { configurable: true, get() { return broken } }) } catch (e) {}
      }""")
    for path in ('/', '/experiment/gravity', '/solve/latest-brake', '/review', '/films', '/mission/escape-from-earth'):
        assert a.go(path).status == 200, path
        a.page.wait_for_timeout(1000)
        assert a.page.get_by_text('This page stopped working').count() == 0, (path, a.problems[-3:])
        expect(a.page.get_by_role('navigation', name='Main')).to_be_visible()
        a.page.wait_for_timeout(1500)
    problems = [p for p in a.problems if 'page error' in p]
    assert not problems, problems


def main():
    only = [x for x in os.getenv('ONLY', '').split(',') if x]
    tested = ROOT / 'TESTED_COMMIT'
    print('Testing commit', tested.read_text(encoding='utf8').strip() if tested.exists() else 'unknown (the working folder, not a clean copy)', flush=True)
    start_judge0()
    set_rules(RULES)
    seed_topics()
    seed_problems()
    (ROOT / '.next-test/usage.json').unlink(missing_ok=True)
    servers = []
    try:
        servers.append(start_next(3100, '.next-test', test_env(), MODE))
        servers.append(start_next(3101, '.next-test-bare', {}, MODE))
        with sync_playwright() as driver:
            browser = getattr(driver, BROWSER).launch(executable_path=os.getenv('CHROMIUM') if BROWSER == 'chromium' else None)
            print(f'{BROWSER} {browser.version}, next {MODE}', flush=True)
            for code, title, run in TESTS:
                if only and code not in only: continue
                app, begin, detail, result = App(browser), time.time(), '', 'PASS'
                try: run(app)
                except Exception as error:
                    detail = str(error).strip()[:900] or traceback.format_exc()[-600:]
                    result = 'SKIP' if detail.startswith('SKIP') else 'FAIL'
                    if result == 'FAIL' and os.getenv('SHOTS'): app.page.screenshot(path=f"{os.environ['SHOTS']}/{BROWSER}-{code}.png")
                app.context.close()
                RESULTS.append(result)
                print(f'{result} {code} {title} ({time.time() - begin:.1f} s)' + (f'\n     {detail}' if detail else ''), flush=True)
            browser.close()
    finally:
        for server in servers: server.terminate()
    print({name: RESULTS.count(name) for name in ('PASS', 'FAIL', 'SKIP')}, flush=True)
    sys.exit(1 if 'FAIL' in RESULTS else 0)


main()
