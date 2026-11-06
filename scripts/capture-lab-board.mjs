import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join,resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const cached=join(homedir(),'AppData/Local/ms-playwright/chromium-1248/chrome-win64/chrome.exe');
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(existsSync(cached)?cached:undefined)});
try{const page=await browser.newPage({viewport:{width:2048,height:1400}});await page.goto(pathToFileURL(resolve('artifacts/pattern-lab/index.html')).href);await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await page.screenshot({path:'artifacts/pattern-lab/board.png',fullPage:true});console.log('Saved real-browser pattern contact sheet.');}finally{await browser.close();}
