"""Whole-app tests T01 to T56, against the Firebase emulator. Run: npm run test:app

Needs Java, the firebase CLI and Python Playwright. Options, set as environment variables:
BROWSER=chromium|firefox|webkit, MODE=start|dev, CHROMIUM=<path>, ONLY=T06,T12, SHOTS=<folder>, SKIP_BUILD=1
"""
import os, re, sys, time, traceback, urllib.request
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

sys.path.insert(0, str(Path(__file__).parent))
from support import *

URL, BARE = 'http://localhost:3100', 'http://localhost:3101'
BROWSER, MODE = os.getenv('BROWSER', 'chromium'), os.getenv('MODE', 'start')
PASSWORD = ' Orbit-test 42 '  # Spaces at both ends: the form must not trim a password.
STORE_CALLS = re.compile(r'127\.0\.0\.1:8080')
TESTS, RESULTS = [], []


def test(code, title):
    return lambda fn: TESTS.append((code, title, fn)) or fn


class App:
    """One fresh browser profile."""
    def __init__(self, browser, **options):
        self.context = browser.new_context(**{'viewport': {'width': 1366, 'height': 768}, **options})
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

    def open(self, name='login', path='/auth'):
        self.go(path)
        self.page.get_by_role('navigation', name='Main').get_by_role('link', name={'login': 'Sign In', 'register': 'Sign Up'}[name]).click()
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

    def login(self, email, password=PASSWORD, path='/auth'):
        self.open('login', path)
        self.fill(email=email, password=password)
        self.submit()
        expect(self.form).to_have_count(0)

    def logout(self):
        button = self.page.get_by_role('button', name='Log out')
        account = self.page.get_by_test_id('account')
        expect(button.or_(account).first).to_be_visible()  # The log out page shows the button itself.
        if not button.count(): account.click()
        button.first.click()
        expect(button.or_(account)).to_have_count(0)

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
    expect(a.page.get_by_role('heading', name='Code the universe.', level=1)).to_be_visible()


@test('T02', 'Signed-out student reaches the welcome page, with no trap in Back')
def _(a):
    a.go('/dsa')
    a.go('/')
    a.page.wait_for_url('**/auth')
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
    expect(a.form).to_have_count(0)
    assert a.page.url.endswith('/dsa')
    assert len(a.calls('signInWithPassword')) == 1
    a.go('/auth')
    a.page.wait_for_url(URL + '/')
    expect(a.page.get_by_test_id('account')).to_contain_text('ada')
    expect(a.page.get_by_role('link', name='Sum of two numbers', exact=True)).to_be_visible()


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
    expect(a.page.get_by_role('table').get_by_text('Solved', exact=True)).to_be_attached()
    a.logout()
    a.page.wait_for_url('**/logout')
    expect(a.page.get_by_role('heading', level=1)).to_have_text('Until next time.')
    a.page.reload()
    expect(a.page.get_by_role('link', name='Sign in again')).to_be_visible()
    other, _uid = new_user('next')
    a.login(other)
    a.page.wait_for_url(URL + '/')
    expect(a.page.get_by_role('link', name='Sum of two numbers', exact=True)).to_be_visible()
    expect(a.page.get_by_test_id('account')).to_contain_text('next')
    expect(a.page.get_by_role('table').get_by_text('Solved', exact=True)).to_have_count(0)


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
    a.go('/dsa')
    a.page.get_by_role('navigation', name='Main').get_by_role('link', name='Gravity Lab').click()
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
    a.page.wait_for_url('**/auth')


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
    expect(a.page.get_by_test_id('run-report')).to_contain_text('Passed')
    assert len(Judge0.runs) == 1
    a.page.get_by_role('button', name='Submit').click()
    expect(a.form).to_be_visible()
    a.fill(email=email, password=PASSWORD)
    a.submit()
    expect(a.form).to_have_count(0)
    expect(a.page.locator('.cm-content')).to_contain_text('//ok')  # Guest code is kept after login.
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
    a.page.wait_for_url('**/auth')
    a.page.get_by_role('link', name='Sign In').click()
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
    a.page.get_by_role('link', name='learn to code', exact=True).click()
    a.page.wait_for_url('**/dsa')
    a.page.get_by_role('link', name='Graphs').click()
    expect(heading).to_have_text('Graphs')
    a.page.go_back()
    expect(heading).to_have_text('DSA Mastery')
    a.page.go_back()
    expect(heading).to_contain_text('universe.')
    a.page.go_forward()
    expect(a.page.get_by_test_id('topic-card')).to_have_count(3)


@test('T40', 'An unknown address gives a 404 page with working ways out')
def _(a):
    for path in ('/nowhere', '/dsa/nowhere', '/problems'):
        assert a.go(path).status == 404, path
    expect(a.page.get_by_role('heading', level=1)).to_have_text('Lost in orbit.')
    for name in ('Return home', 'DSA roadmap', 'Explore the laboratory'):
        expect(a.page.get_by_role('main').get_by_role('link', name=name)).to_be_visible()


TOUR = ['/auth', '/login', '/register', '/forgot-password', '/logout', '/dsa', '/dsa/article/arrays/basics', '/problems/sum-two', '/dsa/topic/introduction/whyDsa', '/dsa/topic/introduction/setup',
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
    expect(a.page.get_by_role('link', name='Sum of two numbers', exact=True)).to_be_visible()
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
        if a.page.evaluate('document.activeElement.textContent') == 'Sign In': break
    a.page.keyboard.press('Enter')
    expect(a.page.locator('#email')).to_be_focused()
    a.page.keyboard.type(email)
    a.page.keyboard.press('Tab')
    a.page.keyboard.type(PASSWORD)
    a.page.keyboard.press('Enter')
    expect(a.form).to_have_count(0)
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
        b.go('/auth')
        b.page.wait_for_timeout(2000)
        before = b.page.evaluate('window.frames_')
        b.page.wait_for_timeout(1500)
        moved = b.page.evaluate('window.frames_') - before
        assert moved < 10, moved
        expect(b.page.get_by_role('heading', name='Code the universe.')).to_be_visible()
    finally: b.context.close()


@test('T45', 'Production build serves every route with the right status')
def _(a):
    assert MODE == 'start', 'SKIP: needs MODE=start'
    for path, status in [(p, 200) for p in ['/', *TOUR]] + [('/nowhere', 404), ('/problems/nope', 404), ('/api/hello', 200)]:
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


@test('T47', 'The guest limit on code runs cannot be avoided with a false address')
def _(a):
    start = len(Judge0.runs)
    codes = [a.context.request.post(URL + '/api/judge0/submit', headers={'X-Forwarded-For': f'10.0.0.{i}', 'X-Real-IP': f'10.0.1.{i}'},
                                    data={'source_code': 'int main(){}', 'language_id': 54}).status for i in range(30)]
    assert codes[-10:] == [429] * 10 and len(Judge0.runs) - start <= 20, codes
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
    a.go('/auth')
    expect(a.page.get_by_role('link', name=re.compile('Challenge the AI'))).to_have_attribute('href', '/gravity.html#blind')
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
        b.go('/auth')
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
        expect(heading).to_have_text(name.replace(' B', '\u00a0B').replace(' 3', '\u00a03'), use_inner_text=False)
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


@test('T55', 'The home page shows only real progress, and the problem list can be searched')
def _(a):
    email, uid = new_user('journal')
    a.login(email)
    step = a.page.get_by_test_id('next-step')
    expect(step).to_contain_text('New here? Follow these steps in order.')
    expect(step.get_by_role('link')).to_have_count(3)
    expect(step.get_by_role('link').first).to_have_attribute('href', '/gravity.html')
    expect(step).to_contain_text('A good first problem')
    expect(a.page.get_by_test_id('progress')).to_contain_text('0 of 2')
    expect(a.page.get_by_test_id('missions').get_by_text('Open', exact=True)).to_have_count(3)
    expect(a.page.get_by_text('No experiments yet.')).to_be_visible()
    put(f'users/{uid}', {'uid': uid, 'email': email, 'displayName': 'journal', 'solvedProblems': ['sum-two'], 'starredProblems': ['fall-time']})
    a.page.evaluate("""(uid) => { localStorage.setItem('phycode-orbit-lab-v1', JSON.stringify({ session: { runs: 2, hints: 0, escapeSolved: true }, code: '' }))
      localStorage.setItem(`code-${uid}-fall-time`, '"x"') }""", uid)
    a.page.reload()
    expect(a.page.get_by_test_id('progress')).to_contain_text('1 of 2')
    expect(step).to_contain_text('Your code is waiting in')
    expect(a.page.get_by_role('link', name='Continue: Fall time')).to_have_attribute('href', '/problems/fall-time')
    expect(a.page.get_by_test_id('missions').get_by_text('Done', exact=True)).to_have_count(1)
    expect(a.page.get_by_text('2 experiments run.')).to_be_visible()
    rows = a.page.locator('tbody tr')
    expect(rows).to_have_count(2)
    a.page.get_by_label('Search problems').fill('fall')
    expect(rows).to_have_count(1)
    a.page.get_by_label('Progress', exact=True).select_option('solved')
    expect(a.page.get_by_text('No problem matches.')).to_be_visible()
    a.page.get_by_role('button', name='Show all problems').click()
    expect(rows).to_have_count(2)
    a.page.get_by_label('Progress', exact=True).select_option('starred')
    expect(rows).to_have_count(1)


@test('T56', 'The orbit picture shows numbers that obey gravity')
def _(a):
    a.go('/auth')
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
        b.go('/auth')
        still = b.page.get_by_test_id('orbit-stage')
        still.scroll_into_view_if_needed()
        before = still.locator('dd').all_inner_texts()
        b.page.wait_for_timeout(700)
        assert still.locator('dd').all_inner_texts() == before
        expect(still.get_by_role('button', name='Play')).to_be_visible()
    finally: b.context.close()


def main():
    only = [x for x in os.getenv('ONLY', '').split(',') if x]
    start_judge0()
    set_rules(RULES)
    seed_topics()
    seed_problems()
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
