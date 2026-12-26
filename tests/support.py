"""Local services for tests/app.py: seed data, a stand-in for Judge0, and the Next.js servers."""
import json, os, re, subprocess, threading, time, urllib.error, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROJECT = 'demo-phycode'
AUTH = 'http://127.0.0.1:9099'
STORE = 'http://127.0.0.1:8080'
DOCS = f'/v1/projects/{PROJECT}/databases/(default)/documents'
RULES = (ROOT / 'firestore.rules').read_text(encoding='utf8')


def call(method, url, body=None):
    request = urllib.request.Request(url, method=method, data=None if body is None else json.dumps(body).encode(),
                                     headers={'Content-Type': 'application/json', 'Authorization': 'Bearer owner'})
    with urllib.request.urlopen(request, timeout=20) as response:
        return json.loads(response.read() or b'{}')


def encode(v):
    if v is None: return {'nullValue': None}
    if isinstance(v, bool): return {'booleanValue': v}
    if isinstance(v, int): return {'integerValue': str(v)}
    if isinstance(v, float): return {'doubleValue': v}
    if isinstance(v, str): return {'stringValue': v}
    if isinstance(v, list): return {'arrayValue': {'values': [encode(x) for x in v]}}
    return {'mapValue': {'fields': {k: encode(x) for k, x in v.items()}}}


def decode(v):
    kind, value = next(iter(v.items()))
    if kind == 'arrayValue': return [decode(x) for x in value.get('values', [])]
    if kind == 'mapValue': return {k: decode(x) for k, x in value.get('fields', {}).items()}
    return int(value) if kind == 'integerValue' else value


def put(path, data):
    call('PATCH', f'{STORE}{DOCS}/{path}', {'fields': {k: encode(v) for k, v in data.items()}})


def get(path):
    try:
        return {k: decode(v) for k, v in call('GET', f'{STORE}{DOCS}/{path}').get('fields', {}).items()}
    except urllib.error.HTTPError as error:
        if error.code == 404: return None
        raise


def clear(collection):
    for item in call('GET', f'{STORE}{DOCS}/{collection}?pageSize=300').get('documents', []):
        call('DELETE', f'{STORE}/v1/{item["name"]}')


def set_rules(text):
    call('PUT', f'{STORE}/emulator/v1/projects/{PROJECT}:securityRules', {'rules': {'files': [{'name': 'firestore.rules', 'content': text}]}})


def as_student(method, path, body=None, token=None):
    """One database request as a browser would send it, under the rules. Returns the status code."""
    request = urllib.request.Request(f'{STORE}{path}', method=method, data=None if body is None else json.dumps(body).encode(),
                                     headers={'Content-Type': 'application/json', **({'Authorization': f'Bearer {token}'} if token else {})})
    try:
        with urllib.request.urlopen(request, timeout=20) as response: return response.status
    except urllib.error.HTTPError as error: return error.code


def token_for(email, password):
    return call('POST', f'{AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key',
                {'email': email, 'password': password, 'returnSecureToken': True})['idToken']


def mail(kind, email):
    codes = call('GET', f'{AUTH}/emulator/v1/projects/{PROJECT}/oobCodes').get('oobCodes', [])
    return [c for c in codes if c['requestType'] == kind and c['email'] == email]


def create_account(email, password, name=''):
    return call('POST', f'{AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key',
                {'email': email, 'password': password, 'displayName': name, 'returnSecureToken': True})['localId']


def token_of(email, password=' Orbit-test 42 '):
    return call('POST', f'{AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {'email': email, 'password': password, 'returnSecureToken': True})['idToken']


def account(email):
    users = call('POST', f'{AUTH}/identitytoolkit.googleapis.com/v1/projects/{PROJECT}/accounts:lookup', {'email': [email]}).get('users', [])
    return users[0] if users else None


def seed_topics():
    clear('topics')
    put('topics/arrays', {
        'title': 'Arrays', 'slug': 'arrays', 'difficulty': 'Beginner', 'estHours': 4, 'serial': 1, 'blurb': 'Store values side by side.',
        'subtopics': [
            {'title': 'Array basics', 'slug': 'arrays/basics', 'githubPath': '04.Arrays/01 basics.cpp', 'content': [
                {'type': 'heading', 'level': 2, 'content': 'Reading an item'},
                {'type': 'paragraph', 'content': 'An index starts at zero.'},
                {'type': 'code', 'language': 'cpp', 'title': 'Read', 'content': 'int a[3] = {4, 5, 6};\nstd::cout << a[0];  // ' + 'long ' * 60},
                {'type': 'list', 'items': ['Constant time', 'Fixed size']},
                {'type': 'mystery'}, None, {'type': 'heading', 'level': 99, 'content': 'Damaged level'},
                {'type': 'image', 'src': 'javascript:alert(1)'}, {'type': 'list', 'items': 'not a list'}]},
            {'title': 'Two pointers', 'slug': 'arrays/two-pointers', 'content': [{'type': 'paragraph', 'content': 'Move from both ends.'}]},
            {'title': 'Empty lesson', 'slug': 'arrays/empty'}]})
    # Damaged on purpose: wrong types, a map where a list belongs, no slug.
    put('topics/damaged', {'title': 7, 'serial': 2, 'estHours': 'many', 'difficulty': 'Huge', 'subtopics': {'title': 'Only child'}})
    put('topics/graphs', {'title': 'Graphs', 'slug': 'graphs', 'difficulty': 'Advanced', 'estHours': 9, 'serial': 3, 'blurb': 'Nodes and edges.',
                          'content': [{'type': 'paragraph', 'content': 'A graph has nodes.'}]})


def seed_problems():
    clear('problems')
    for order, (pid, title, level) in enumerate([('sum-two', 'Sum of two numbers', 'Easy'), ('fall-time', 'Fall time', 'Medium')], 1):
        put(f'problems/{pid}', {
            'title': title, 'difficulty': level, 'category': 'Basics', 'order': order, 'likes': 3, 'dislikes': 1, 'link': '', 'videoId': '',
            'problemStatement': 'Read two numbers.\\nPrint their sum.', 'constraints': '1 <= a <= 1,000, 1 <= b <= 1,000',
            'starterCode': '#include <iostream>\nint main() {\n  // Write your code here\n}', 'dsaTag': ['math'], 'phyTag': [],
            'examples': [{'id': '1', 'inputText': '2 3', 'outputText': '5'}, {'id': '2', 'inputText': '10 4', 'outputText': '14'}]})


class Judge0(BaseHTTPRequestHandler):
    """Answers by a marker in the code, such as //compile. It never runs the code."""
    runs, polls, mode = [], {}, 'ok'
    STATUS = {'ok': (3, 'Accepted'), 'wrong': (4, 'Wrong Answer'), 'slow': (5, 'Time Limit Exceeded'), 'compile': (6, 'Compilation Error'), 'crash': (11, 'Runtime Error (NZEC)')}

    def log_message(self, *_): pass

    def answer(self, code, body):
        data = json.dumps(body).encode()
        self.send_response(code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        if Judge0.mode == 'down': return self.answer(500, {'error': 'down'})
        if Judge0.mode == 'limit': return self.answer(429, {'message': 'quota'})
        Judge0.runs.append(body)
        self.answer(201, {'token': f'token-{len(Judge0.runs):08d}'})

    def do_GET(self):
        token = re.search(r'token-(\d+)', self.path)
        body = Judge0.runs[int(token[1]) - 1]
        Judge0.polls[token[1]] = Judge0.polls.get(token[1], 0) + 1
        if Judge0.polls[token[1]] == 1: return self.answer(200, {'status': {'id': 2, 'description': 'Processing'}})
        kind = next((k for k in Judge0.STATUS if f'//{k}' in body['source_code']), 'ok')
        number, text = Judge0.STATUS[kind]
        self.answer(200, {'status': {'id': number, 'description': text}, 'time': '0.01', 'memory': 900,
                          'stdout': {'ok': body.get('expected_output', ''), 'wrong': '999'}.get(kind),
                          'compile_output': "error: expected ';'" if kind == 'compile' else None,
                          'stderr': 'segmentation fault' if kind == 'crash' else None})


class Model(BaseHTTPRequestHandler):
    """Stands in for the AI model. No test ever reaches the real one."""
    asked, mode, text = [], 'ok', 'Think of light from a lamp. What happens to it when you stand twice as far away?'

    def log_message(self, *_): pass

    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        Model.asked.append(body)
        mode = Model.mode
        if mode == 'slow': time.sleep(1.5)
        data = json.dumps({'error': {'type': 'overloaded_error'}} if mode == 'down' else {
            'stop_reason': 'refusal' if mode == 'refuse' else 'end_turn', 'usage': {'input_tokens': 500, 'output_tokens': 60},
            'content': [] if mode == 'refuse' else [{'type': 'thinking', 'thinking': ''}, {'type': 'text', 'text': Model.text}]}).encode()
        self.send_response(529 if mode == 'down' else 200)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def start_judge0():
    for port, handler in ((8099, Judge0), (8098, Model)):
        server = ThreadingHTTPServer(('127.0.0.1', port), handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()


OFF = {name: '' for name in ('NEXT_PUBLIC_FIREBASE_API_KEY', 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN', 'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
                             'NEXT_PUBLIC_FIREBASE_EMULATOR', 'RAPIDAPI_KEY', 'JUDGE0_URL', 'PHI_AI', 'ANTHROPIC_API_KEY', 'PHI_TEST_URL', 'PHI_PROVIDER', 'PHI_API_KEY', 'PHI_MODEL', 'PHI_BASE_URL')}


def test_env():
    lines = (ROOT / 'tests/emulator/test.env').read_text(encoding='utf8').splitlines()
    return dict(line.split('=', 1) for line in lines if '=' in line and not line.startswith('#'))


def start_next(port, folder, values, mode):
    """mode 'start' builds and serves production. mode 'dev' runs the development server."""
    env = {**os.environ, **OFF, **values, 'NEXT_DIST_DIR': folder, 'NEXT_TELEMETRY_DISABLED': '1'}
    env.pop('NODE_ENV', None)
    cli = ['node', str(ROOT / 'node_modules/next/dist/bin/next')]
    if mode == 'start' and not os.getenv('SKIP_BUILD'):
        build = subprocess.run([*cli, 'build'], cwd=ROOT, env=env, capture_output=True, text=True, encoding='utf8')
        assert build.returncode == 0, build.stdout[-3000:] + build.stderr[-3000:]
    # A server left from an earlier run would answer in place of this build and test old code.
    try:
        urllib.request.urlopen(f'http://127.0.0.1:{port}/favicon.png', timeout=2)
        raise AssertionError(f'Port {port} is already serving something: stop it first, or this run would test old code')
    except OSError:
        pass
    log = open(ROOT / folder / 'server.log', 'w', encoding='utf8') if (ROOT / folder).exists() else subprocess.DEVNULL
    process = subprocess.Popen([*cli, mode, '-p', str(port)], cwd=ROOT, env=env, stdout=log, stderr=log)
    for _ in range(120):
        try:
            urllib.request.urlopen(f'http://127.0.0.1:{port}/favicon.png', timeout=2)
            assert process.poll() is None, f'The Next.js server on {port} stopped; something else answered'
            return process
        except OSError:
            assert process.poll() is None, 'The Next.js server stopped'
            time.sleep(.5)
    raise AssertionError('The Next.js server did not start')
