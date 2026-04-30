const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const MarkdownIt = require('markdown-it');

const mdFile = process.argv[2];
const pdfFile = process.argv[3];
const styleFile = process.argv[4] || path.join(__dirname, 'pdf-style-colorful.css');

if (!mdFile || !pdfFile) {
  console.error('Usage: node md2pdf-colorful.js <input.md> <output.pdf> [style.css]');
  process.exit(1);
}

const md = new MarkdownIt({
  html: true,
  linkify: true,
  typographer: true,
  breaks: true
});

const markdownContent = fs.readFileSync(mdFile, 'utf-8');
const styleContent = fs.readFileSync(styleFile, 'utf-8');

// 提取标题作为 PDF 文件名
const titleMatch = markdownContent.match(/^#\s+(.+)$/m);
const title = titleMatch ? titleMatch[1].trim() : 'Document';

// 添加封面页
const coverHTML = `
<div class="cover">
  <h1>${title}</h1>
  <div class="subtitle">AI 墨水屏产品讨论总结</div>
  <div class="meta">
    <p>整理时间：2026-03-31</p>
    <p>整理者：Miumiu</p>
  </div>
</div>
`;

const htmlContent = md.render(markdownContent);

const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>${title}</title>
  <style>
    ${styleContent}
  </style>
</head>
<body>
  ${coverHTML}
  ${htmlContent}
  <div class="footer">
    <p>本文档由 Miumiu 整理生成 · ${new Date().toISOString().split('T')[0]}</p>
  </div>
</body>
</html>
`;

(async () => {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--font-render-hinting=medium'
    ]
  });
  
  console.log('Creating page...');
  const page = await browser.newPage();
  
  // 设置页面内容
  await page.setContent(html, { 
    waitUntil: 'networkidle0',
    timeout: 60000
  });
  
  // 等待字体加载
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  console.log('Generating PDF...');
  await page.pdf({
    path: pdfFile,
    format: 'A4',
    printBackground: true,
    margin: {
      top: '2cm',
      bottom: '2cm',
      left: '2cm',
      right: '2cm'
    },
    displayHeaderFooter: false,
    preferCSSPageSize: true
  });
  
  await browser.close();
  console.log(`✅ PDF generated successfully: ${pdfFile}`);
  console.log(`   File size: ${fs.statSync(pdfFile).size} bytes`);
})();
