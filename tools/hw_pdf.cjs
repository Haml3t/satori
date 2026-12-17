// Render frozen homework to PDFs (problems + separate key). PW=<playwright-core dir> node tools/hw_pdf.cjs frozen.json outdir
const path = require("path"), fs = require("fs");
const { chromium } = require(process.env.PW || "playwright-core");
const [inF, outD0] = process.argv.slice(2), outD = path.resolve(outD0);
const hw = JSON.parse(fs.readFileSync(inF, "utf8")), root = path.resolve(__dirname, "..");
const L = "ABCD", esc = (s) => String(s ?? "");
function page(key, withKey = false) {
  let sec = "", body = "";
  for (const it of hw.items) {
    if (it.section !== sec) { sec = it.section; body += `<h2>${sec}</h2>`; }
    if (key) {
      const ans = it.fmt === "mcq" ? `${L[it.answer]}) ${it.choices[it.answer]}` : esc(it.accepted?.[0] ?? it.value);
      body += `<div class="k"><b>${it.n}.</b> ${ans} <span class="ex">${esc(it.expl).replace(/<[^>]+>/g, " ").slice(0, 400)}</span></div>`;
    } else {
      body += `<div class="q"><div class="n">${it.n}</div><div class="b">${it.passage ? `<div class="p">${it.passage}</div>` : ""}<div class="s">${it.stem}</div>
        ${it.fmt === "mcq" ? `<ol class="c">${it.choices.map((c, i) => `<li><b>${L[i]})</b> ${c}</li>`).join("")}</ol>` : `<div class="spr">Answer: ____________</div>`}</div></div>`;
    }
  }
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><link rel="stylesheet" href="file://${root}/vendor/katex/katex.min.css">
<script src="file://${root}/vendor/katex/katex.min.js"></script><script src="file://${root}/vendor/katex/auto-render.min.js"></script>
<style>body{font:11pt/1.4 Georgia,serif;margin:0} h1{font-size:15pt;margin:0 0 4px} h2{font-size:12pt;border-bottom:1px solid #999;margin:18px 0 8px;break-after:avoid}
.q{display:flex;gap:10px;break-inside:avoid;margin:0 0 16px;padding-bottom:40px;border-bottom:1px dotted #ccc}.n{font-weight:bold;min-width:22px}.b{flex:1}
.c{list-style:none;padding:0;margin:6px 0 0;display:grid;grid-template-columns:1fr 1fr;gap:4px 20px}.spr{margin-top:10px}
svg{max-width:300px;height:auto;display:block;margin:6px 0} table{border-collapse:collapse;margin:6px 0} td,th{border:1px solid #888;padding:2px 8px}
.k{margin:0 0 8px;break-inside:avoid}.ex{color:#444;font-size:9.5pt;display:block;margin-left:22px} .sr-only{display:none}</style></head><body>
<h1>${hw.title}${key ? " — Answer key" : ""}</h1><p style="margin:0 0 10px;color:#555">${key ? "Grade your own work: mark an X next to each number you got wrong, and a G next to any you guessed. Bring the marked sheet on Thursday." : "Name: ____________ &nbsp; Show your work. Desmos is allowed. Write G next to any question you guessed on. Do all " + hw.items.length + " before checking the answer key at the end."}</p>${body}${withKey ? `<div style="break-before:page"></div>${page(true).match(/<h1>[\s\S]*(?=<script>renderMath)/)[0]}` : ""}
<script>renderMathInElement(document.body,{delimiters:[{left:"$",right:"$",display:false}],ignoredClasses:["nomath"],throwOnError:false});document.title="done"</script></body></html>`;
}
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME });
  for (const key of [false, true]) {
    const f = path.join(outD, key ? "key.html" : "hw.html"); fs.writeFileSync(f, page(key, !key));
    const p = await b.newPage(); await p.goto("file://" + f); await p.waitForFunction(() => document.title === "done");
    await p.pdf({ path: path.join(outD, key ? "key.pdf" : "hw.pdf"), format: "Letter", margin: { top: "0.6in", bottom: "0.6in", left: "0.7in", right: "0.7in" } });
    await p.screenshot({ path: path.join(outD, key ? "key.png" : "hw.png"), fullPage: true });
  }
  await b.close(); console.log("ok");
})();
