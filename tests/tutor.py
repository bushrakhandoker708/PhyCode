"""Install playwright and Chromium. Run from project root with python tests/tutor.py."""
from pathlib import Path
import os, json
from playwright.sync_api import sync_playwright

with sync_playwright() as driver:
    browser=driver.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--no-zygote','--single-process','--disable-gpu'] if os.getenv('CHROMIUM') else [])
    p=browser.new_page(reduced_motion="reduce")
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.set_default_timeout(8500)
    p.goto(Path('public/gravity.html').resolve().as_uri())
    p.click('#choices button:nth-child(3)')
    def run(expr):
        p.fill('#code','def gravity(r):\n    return '+expr)
        p.click('#run')
        p.wait_for_function("!document.querySelector('#run').disabled")
        return p.inner_text('#diagnosis')
    run('1/r')
    assert '1/4' in p.inner_text('#hint')
    p.click('#more')
    assert '0.5' in p.inner_text('#hint')
    p.click('#more')
    assert 'line 2' in p.inner_text('#hint')
    p.click('#practice')
    p.click('#challenge button:first-child')
    assert 'Try again' in p.inner_text('#challenge')
    p.click('#challenge button:last-child')
    assert 'Correct' in p.inner_text('#challenge')
    p.click('#tutor summary')
    def ask(q,expected):
        p.fill('#query',q)
        p.press('#query','Enter')
        p.locator('#chat p').last.filter(has_text=expected).wait_for()
    ask('why is the circle misleading','hide an error')
    run('1/r**2')
    ask('did my edit work','fell from 0.25 to 0')
    run('1/0')
    ask('help','denominator')
    run('1/r')
    p.evaluate("""async () => {
        window.LanguageModel = {availability:async ()=>'available',create:async()=>({
            prompt:async q=>{window.testPrompt=q;return 'Mock response'},destroy:()=>{}
        })};
        await enableLocal();
    }""")
    p.check('#native')
    ask('Explain my code','Mock response')
    assert 'return 1/r' in p.evaluate('window.testPrompt')
    p.evaluate("() => {LanguageModel.create=async()=>{throw Error('Unavailable')}}")
    ask('mass','AI unavailable')
    p.set_viewport_size({'width':390,'height':850})
    p.click('[data-panel=coach]')
    p.click('#practice')
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    print("Tutor feedback, practice, comparison, debugging, mocked AI and fallback passed.")
