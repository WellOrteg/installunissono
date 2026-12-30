// Instala a versão antiga, abre, espera a atualização publicada, instala e confere se os dados continuam.
const { _electron } = require('playwright'), fs = require('fs'), path = require('path'), { execSync } = require('child_process'), assert = require('assert/strict');
const exe = path.join(process.env.LOCALAPPDATA, 'Programs', 'unissono', 'Unissono.exe'), dados = path.join(process.env.APPDATA, 'Uníssono'), nova = process.argv[2];
const espera = ms => new Promise(r => setTimeout(r, ms)), versao = () => execSync(`powershell -NoProfile -Command "(Get-Item '${exe}').VersionInfo.ProductVersion"`).toString().trim();
(async () => {
  assert.ok(fs.existsSync(exe), 'não instalou em ' + exe + ': ' + fs.readdirSync(path.join(process.env.LOCALAPPDATA, 'Programs')));
  fs.mkdirSync(dados, { recursive: true }); fs.writeFileSync(path.join(dados, 'musicas.json'), JSON.stringify([{ id: 'a', titulo: 'Fica aqui', letra: 'linha' }]));
  console.log('instalada', versao());
  const app = await _electron.launch({ executablePath: exe, env: { ...process.env, UNISSONO_TESTE: '1' } }), p = await app.firstWindow(); await p.waitForSelector('body[data-pronto]');
  await p.waitForSelector('text=Fica aqui'); await p.click('[aria-label="Adicionar Fica aqui ao culto"]'); await p.click('button:has-text("Ir para Ao vivo")'); await p.click('.meio .sl >> nth=0'); await espera(800); await p.screenshot({ path: 'vivo.png' });
  await p.click('#config'); await p.click('main .it button:has-text("Projetores")'); await p.click('button:has-text("Simular a parede")'); await espera(800); await p.screenshot({ path: 'projetores.png' });
  await p.click('main .it button:has-text("Atualização")'); await p.waitForSelector(`text=A versão ${nova} está pronta`, { timeout: 240000 }).catch(async e => { console.log(await p.textContent('main')); throw e; }); await p.screenshot({ path: 'atualizacao.png' }); console.log('baixou');
  await p.click('button:text-is("Atualizar agora")'); await p.click('dialog button[type=submit]');
  for (let i = 0; i < 60 && !versao().startsWith(nova); i++) await espera(2000); console.log('depois', versao()); assert.ok(versao().startsWith(nova));
  await espera(12000); const n = execSync('tasklist /FI "IMAGENAME eq Unissono.exe"').toString(); assert.match(n, /Unissono\.exe/); console.log('reabriu sozinho');
  const m = JSON.parse(fs.readFileSync(path.join(dados, 'musicas.json'))), c = JSON.parse(fs.readFileSync(path.join(dados, 'cultos.json'))); assert.equal(m[0].titulo, 'Fica aqui'); assert.equal(c[0].itens.length, 1); console.log('dados preservados');
  process.exit(0);
})().catch(e => { console.error('FALHOU', e); process.exit(1); });
