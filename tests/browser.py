"""Install playwright and Chromium. Run from project root with python tests/browser.py."""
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
    p.select_option('#examples','narrow')
    p.click('#run')
    p.wait_for_function("!document.querySelector('#run').disabled")
    assert 'Local discrepancy' in p.inner_text('#diagnosis')
    narrow='1/r**2 if r <= 2.01231 or r >= 2.01234 else 0'
    assert 'Local discrepancy' in run(narrow)
    assert p.is_disabled('#exam')
    p.click('#zoom')
    p.click('#map')
    assert 'Error' in p.inner_text('#sampleInfo')
    with p.expect_download() as csv:
        p.click('#csv')
    assert len(csv.value.path().read_text().splitlines())>769
    p.click('#data summary')
    p.check('#fails')
    assert 0<p.locator('#rows tr:visible').count()<p.locator('#rows tr').count()
    p.click('#data summary')
    first=p.inner_text('#audit')
    p.click('[data-to=review]')
    p.click('#runList button')
    p.wait_for_function("!document.querySelector('#run').disabled")
    assert first==p.inner_text('#audit')
    assert 'Local discrepancy' in run('1/r**2 if r < 2.01 or r > 2.11 else 0')
    assert p.is_disabled('#exam')
    assert 'Scale mismatch' in run('1.05/r**2')
    assert 'Different exponent' in run('1/r**1.5')
    run('1/0')
    assert 'ZeroDivision' in p.inner_text('#message')
    run('1/r')
    p.click('#probe')
    p.wait_for_function("!document.querySelector('#run').disabled")
    p.click('#jump')
    p.click("#graphPanel summary")
    for i in range(4):
        p.select_option('#series',index=i)
        p.click('#trace')
        assert 'Step' in p.inner_text('#readout')
    p.click('#tutor summary')
    for message,expected in [('mass','circular speed'),('why','inertia'),('বাংলা','ত্বরণ')]:
        p.fill('#query',message)
        p.press('#query','Enter')
        p.locator('#chat p').last.filter(has_text=expected).wait_for()
    assert 'Matches' in run('1/(r*r)')
    for width in (390,1366):
        p.set_viewport_size({'width':width,'height':860})
        for act in ('escape','blind','review','lab'):
            p.click('[data-to='+act+']')
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
            if act=='escape':
                p.locator('#ev').evaluate('e=>{e.value=1;e.dispatchEvent(new Event("input"))}')
                p.click('#lock')
                assert 'Within' in p.inner_text('#response')
            if act=='blind':
                p.click('#newTrial')
                assert p.get_attribute('#verdict','aria-disabled') == 'true' and p.is_visible('#locked')
                p.click('#verdict',force=True)
                assert 'evidence' in p.inner_text('#feedback')
                p.click('#caseHint')
                p.fill('#trial',p.inner_text('#clue').split('of ')[1].split('. ')[0])
                p.click('#sample')
                _,a,b,ref=map(float,p.locator('#observations tr').first.locator('td').all_inner_texts())
                p.select_option('#suspect','A' if a!=ref else 'B')
                p.select_option('#why','high' if max(a,b)>ref else 'low')
                p.click('#verdict')
                assert 'Correct' in p.inner_text('#feedback')
            if act=='lab' and width==390:
                for tab in ('editor','plot','coach'):
                    p.click('[data-panel='+tab+']')
                    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    p.click('#exam')
    assert p.is_hidden('#missions') and p.is_hidden('#code')
    p.click('#options button')
    if 'Review' in p.inner_text('#outcome'):
        previous=p.inner_text('#question')
        p.click('#back')
        p.click('#exam')
        assert previous!=p.inner_text('#question')
        factor=int(p.inner_text('#question').split(' to ')[1].split()[0])//2
        p.locator('#options').get_by_text('1/'+str(factor**2),exact=True).click()
        assert 'Correct' in p.inner_text('#outcome')
    with p.expect_download() as download:
        p.click('#save')
    result=json.loads(download.value.path().read_text())
    assert result['auditSolved'] and result['escapeSolved']
    assert 'def gravity' not in str(result)
    p.click('#back')
    assert '3 / 3' in p.inner_text('#progress')
    assert not errors, errors
    print('Three missions, tutor, graphs, assessment, export and responsive layout passed.')
