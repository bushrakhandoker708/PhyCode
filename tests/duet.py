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
    p.set_viewport_size({'width':390,'height':850})
    assert p.locator('#run').bounding_box()['y']+45<=850
    run('1/r')
    p.click('#twins')
    assert p.is_disabled('#editMode')
    assert p.inner_text("#rightGap") == "Gap 75.481%"
    p.click('#split')
    assert 0<int(p.input_value('#duetTime'))<720
    p.click('#revise')
    p.set_viewport_size({'width':1366,'height':900})
    p.click('#tutor summary')
    def ask(q,expected):
        p.fill('#query',q)
        p.press('#query','Enter')
        p.locator('#chat p').last.filter(has_text=expected).wait_for()
    ask('r=2.5','150% too high')
    ask('What happens at r = 2.1234?', '112.34% too high')
    ask('r=-1','Choose a radius')
    run('1/r**2')
    p.click('#twins')
    assert 'After' in p.inner_text('#rightName')
    assert 'within tolerance' in p.inner_text('#insight')
    p.click('#radiiMode')
    assert p.is_disabled('#split')
    p.press('#radiiMode','Escape')
    p.click('[data-to=review]')
    p.click('#reason summary')
    p.get_by_text('Double only the probe mass',exact=True).click()
    p.get_by_text('Double the radius',exact=True).last.click()
    assert 'Correct.' in p.inner_text('#reasonFeedback')
    with p.expect_download() as download:
        p.click('#download')
    info=json.loads(download.value.path().read_text())
    assert info['radiusChecks']==2 and info['comparisons']==2
    assert not info['firstReasoningCorrect'] and info['reasoningSolved']
    assert 'def gravity' not in str(info)
    assert not errors,errors
    print('Comparison, custom Python measurements, mobile run, reasoning and export passed')
