const fs = require('fs');
const path = require('path');
const {pathToFileURL} = require('url');
const crypto = require('crypto');
const {chromium} = require('playwright');

// Renders the saved editable master. It never reconstructs or overwrites its text.
const root = path.resolve(__dirname, '..');
const master = process.argv[2] ? path.resolve(process.argv[2]) : path.join(root, 'Gladiator-Arena-Editable.html');
const target = path.join(root, 'Gladiator-Arena-Rulebook.pdf');
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
async function main(){
  if(!chrome) throw new Error('Chrome or Edge is required to export this document.');
  const browser = await chromium.launch({executablePath:chrome,headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1000,height:1200},deviceScaleFactor:1});
    const errors=[];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL(master).href,{waitUntil:'load'});
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all(Array.from(document.images).map(i=>i.decode()));
      const backgrounds=[...new Set(Array.from(document.querySelectorAll('.art-crop,.page:not(.cover)')).map(e=>getComputedStyle(e).backgroundImage))];
      for(const bg of backgrounds){
        if(bg==='none')throw new Error('A card-art background is missing.');
        const img=new Image();img.src=bg.slice(5,-2);await img.decode();
      }
    });
    await page.emulateMedia({media:'print'});
    const check = await page.evaluate(()=>({
      pages:Array.from(document.querySelectorAll('.page')).map((p,i)=>{
        const content=p.querySelector('.page-body,.cover-inner').getBoundingClientRect();
        const footer=p.querySelector('footer').getBoundingClientRect();
        return {number:i+1,title:p.querySelector('h1')?.innerText.replace(/\n/g,' '),contentBottom:Math.round(content.bottom-p.getBoundingClientRect().top),footerTop:Math.round(footer.top-p.getBoundingClientRect().top),clearance:Math.round(footer.top-content.bottom)};
      }),
      brokenImages:Array.from(document.images).filter(i=>!i.complete||!i.naturalWidth).map(i=>i.alt),
      missingAnchors:Array.from(document.querySelectorAll('a[href^="#"]')).filter(a=>!document.querySelector(a.getAttribute('href'))).map(a=>a.getAttribute('href')),
      text:document.querySelector('.book').innerText
    }));
    const bad=check.pages.filter(p=>p.clearance<9);
    const report={generatedAt:new Date().toISOString(),master:path.basename(master),sha256:crypto.createHash('sha256').update(fs.readFileSync(master)).digest('hex'),pageCount:check.pages.length,pages:check.pages,brokenImages:check.brokenImages,missingAnchors:check.missingAnchors,scriptErrors:errors};
    fs.writeFileSync(path.join(root,'source','export-validation.json'),JSON.stringify(report,null,2));
    fs.writeFileSync(path.join(root,'source','exported-text.txt'),check.text);
    if(bad.length||check.brokenImages.length||check.missingAnchors.length||errors.length){
      console.log(JSON.stringify(report,null,2));
      throw new Error('Export stopped. Fix the layout, image, link, or script problems listed above.');
    }
    const pending=target.replace(/\.pdf$/,'.pending.pdf');
    await page.pdf({path:pending,preferCSSPageSize:true,printBackground:true,displayHeaderFooter:false,tagged:true,outline:true});
    fs.renameSync(pending,target);
    // Smaller inspection renders; the public picture version is rendered from the PDF.
    const preview=path.join(root,'..','tmp','rulebook');fs.mkdirSync(preview,{recursive:true});
    for(let i=0;i<check.pages.length;i++) await page.locator('.page').nth(i).screenshot({path:path.join(preview,`page-${String(i+1).padStart(2,'0')}.png`)});
    console.log(JSON.stringify({pdf:target,pageCount:report.pageCount,minimumFooterClearance:Math.min(...report.pages.map(p=>p.clearance)),brokenImages:report.brokenImages,missingAnchors:report.missingAnchors,scriptErrors:report.scriptErrors}));
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
