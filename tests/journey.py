"""One whole student journey in a real browser, with a picture and a log line for each step. Needs the site on localhost.
python tests/journey.py <folder> [http://localhost:3000]"""
import json, os, pathlib, re, sys
from playwright.sync_api import sync_playwright, expect

out, base = pathlib.Path(sys.argv[1]), (sys.argv[2:] or ['http://localhost:3000'])[0]
out.mkdir(parents=True, exist_ok=True)
bank = (pathlib.Path(__file__).parent.parent / 'src/learn/questions.ts').read_text(encoding='utf8')
lines = []


def main(play):
    b = play.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    p = b.new_context(viewport={'width': 1440, 'height': 900}).new_page()
    errors = []
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    phi = p.get_by_role('complementary', name='Phi')
    answer = lambda: phi.get_by_test_id('phi-answer').last
    n = 0

    def step(text, at=None):
        nonlocal n
        n += 1
        if at: at.scroll_into_view_if_needed()
        p.wait_for_timeout(700)
        p.screenshot(path=out / f'{n}.png')
        lines.append(f'{n}. {text}')

    def code(text):
        box = p.locator('.cm-content')
        box.click(); p.keyboard.press('Control+A'); p.keyboard.press('Delete'); box.fill(text)

    def say(text):
        before = phi.get_by_test_id('phi-answer').count()
        phi.get_by_label('Your question or explanation').fill(text)
        p.keyboard.press('Enter')
        expect(phi.get_by_test_id('phi-answer')).to_have_count(before + 1)

    p.goto(base + '/learn/gravitation/inverse-square#code', wait_until='networkidle')
    code('def gravity(r):\n    return 1 / r*r')
    p.get_by_role('button', name='Test my code').click()
    notice = p.get_by_test_id('phi-notice')
    expect(notice).to_be_visible()
    step(f'Wrong code "1 / r*r" is tested. Phi: "{notice.locator("p").inner_text()}"')
    notice.get_by_role('button', name='Show me').click()
    expect(answer()).to_contain_text('(1 / r) * r')
    step('Diagnosis. Phi: "' + ' '.join(answer().locator('p').all_inner_texts()[:4]) + '"')
    answer().get_by_role('button', name='Visualise the error').click()
    compare = p.get_by_test_id('compare')
    expect(compare).to_be_visible()
    step('Experiment: the two curves beside each other, and the same input in both', compare)
    say('the last r multiplies it again')
    step('The student names the cause. Phi: "' + answer().locator('p').first.inner_text() + '"')
    code('def gravity(r):\n    return 1 / (r*r)')
    p.get_by_role('button', name='Test my code').click()
    expect(p.get_by_test_id('agrees')).to_be_visible()
    step('Correction "1 / (r*r)": ' + p.get_by_test_id('agrees').inner_text().split('\n')[0], p.get_by_test_id('agrees'))
    card = p.get_by_test_id('card-draft')
    front = ' / '.join(x.input_value() for x in card.locator('textarea, input').all())
    step(f'Flashcard from the student\'s own line: "{front[:260]}"', card)
    p.get_by_role('button', name='Save this card').click()
    # The page itself asks a new question about the same kind of mistake. Only its answer closes the mistake.
    question = p.locator('main').get_by_test_id('question').last
    text = question.locator('p').nth(1).inner_text()
    body = next(line for line in bank.splitlines() if json.dumps(text, ensure_ascii=False) in line)
    options = json.loads(re.search(r'\[("(?:[^"\\]|\\.)*"(?:, "(?:[^"\\]|\\.)*")*)\], (\d)', body).group(0).rsplit(', ', 1)[0])
    right = int(re.search(r'\], (\d),', body).group(1))
    question.get_by_role('button', name=options[right], exact=True).click()
    expect(question).to_contain_text('Right.')
    step(f'Follow-up without help: "{text}" Answer: "{options[right]}". Right.', question)
    p.goto(base + '/review', wait_until='networkidle')
    p.reload(wait_until='networkidle')
    p.keyboard.press('Escape')
    step('After a full reload the mistake, the card and the answer are still on the Review page')
    data = p.evaluate("() => JSON.parse(localStorage.getItem('phycode-learn-v1:guest'))")
    kept = {'mistakes': [{k: m.get(k) for k in ('title', 'wrote', 'repaired', 'alone', 'help')} for m in data['mistakes']], 'cards': [{k: c.get(k) for k in ('front', 'due')} for c in data['cards']], 'answers': data['answers']}
    lines.append('\nSaved in the browser after the reload:\n\n```json\n' + json.dumps(kept, ensure_ascii=False, indent=1) + '\n```')
    lines.append(f'\nConsole and page errors during the journey: {errors or "none"}')
    b.close()


with sync_playwright() as play: main(play)
(out / 'journey.md').write_text('# One student journey, recorded by `tests/journey.py`\n\n' + '\n'.join(lines) + '\n', encoding='utf8')
print('\n'.join(lines))
