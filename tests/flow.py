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
    for width in (320,390,768,1024,1366):
        p.set_viewport_size({'width':width,'height':850})
        p.reload()
        p.evaluate("document.fonts.ready")
        def check():
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
        check()
        if width>680:
            p.click('#primaryNext')
            assert p.evaluate('document.activeElement.parentNode.id')=='choices'
        p.click('#choices button:nth-child(2)')
        p.click('#run')
        p.wait_for_function('!!data')
        check()
        assert p.locator('#space').bounding_box()['height']>200
        assert '100%' in p.text_content('#difference')
        p.click('#tutorLink')
        assert p.is_visible('#query')
        check()
        p.click('#editAgain')
        p.fill('#code','def gravity(r):\n    return 1 / r**2')
        p.click('#run')
        p.wait_for_function('data?.pass')
        check()
        p.click('#primaryNext')
        assert p.is_visible('#test')
        factor=int(p.inner_text('#question').split(' to ')[1].split()[0])//2
        p.locator('#options').get_by_text('1/'+str(factor**2),exact=True).click()
        p.click('#back')
        assert p.locator('#trail .complete').count()==4
        check()
    assert not errors,errors
    print('Guided flow passed at five widths')
