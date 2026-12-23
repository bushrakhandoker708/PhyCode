"""Pictures of every new feature, on a desktop and on a phone. Needs the site on localhost.
python tests/gallery.py <folder> [http://localhost:3000]"""
import os, pathlib, re, sys
from playwright.sync_api import sync_playwright

out, base = pathlib.Path(sys.argv[1]), (sys.argv[2:] or ['http://localhost:3000'])[0]
out.mkdir(parents=True, exist_ok=True)


def say(p, text):
    p.get_by_label('Your question or explanation').fill(text)
    p.keyboard.press('Enter')
    p.wait_for_timeout(500)


def phi(p, *texts, language=None):
    p.get_by_role('button', name='Open Phi').click()
    if language: p.get_by_label('Language').select_option(language)
    for text in texts: say(p, text)


def code(p, text):
    box = p.locator('.cm-content')
    box.click(); p.keyboard.press('Control+A'); p.keyboard.press('Delete'); box.fill(text)
    p.get_by_role('button', name='Test my code').click()
    p.wait_for_timeout(1200)


def claim(p):
    p.get_by_role('button', name='It is true', exact=True).click()
    p.get_by_role('button', name='Run my experiment').click()


SHOTS = [
    ('library', '/learn', None), ('chapter-learn', '/learn/gravitation/inverse-square', None), ('chapter-predict', '/learn/mechanics/projectiles#predict', None),
    ('chapter-experiment', '/learn/fluids/buoyancy#experiment', None), ('chapter-verify', '/learn/fluids/buoyancy#verify', None), ('chapter-review', '/learn/fluids/buoyancy#review', None),
    ('experiments', '/experiment', None), ('equation', '/experiment/kinetic-energy', None), ('claim', '/experiment/claims/best-angle', claim),
    ('practice', '/practice', None), ('code-check', '/practice/debug?equation=gravity', lambda p: code(p, 'def gravity(r):\n    return 1 / r*r')),
    ('search', '/search?q=why+do+objects+float', None), ('review', '/review', None),
    ('phi-typo', '/learn', lambda p: phi(p, 'expain antipartice')), ('phi-bangla', '/experiment/gravity', lambda p: phi(p, 'মহাকর্ষ কী?', language='bn')),
    ('phi-teach', '/learn', lambda p: phi(p, 'Let me teach you gravity', 'It is 1/r^2 because it spreads over a sphere')), ('phi-quiz', '/learn', lambda p: phi(p, 'test me on momentum')),
    ('phi-settings', '/phi', None),
]
with sync_playwright() as play:
    b = play.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None)
    for size, view in (('desktop', {'width': 1440, 'height': 900}), ('phone', {'width': 390, 'height': 844})):
        for name, path, do in SHOTS:
            p = b.new_context(viewport=view).new_page()
            errors = []
            p.on('pageerror', lambda e: errors.append(str(e)[:200]))
            reply = p.goto(base + path, wait_until='load', timeout=90000)
            p.wait_for_timeout(1800)
            try:
                if do: do(p)
            except Exception as error: errors.append(str(error)[:200])
            p.wait_for_timeout(700)
            p.screenshot(path=out / f'{size}-{name}.png')
            print(size, name, reply.status, errors or '', flush=True)
            p.context.close()
    b.close()
