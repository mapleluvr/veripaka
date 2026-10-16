import { createServer } from 'node:http';

export async function startApp({ accent = '#2563eb' } = {}) {
  if (!/^#[a-f0-9]{6}$/i.test(accent)) throw new Error('Use a six-digit CSS accent color.');
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Settings example</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; background: #f1f5f9; color: #0f172a; font: 16px Arial, sans-serif; }
main { width: 480px; margin: 70px auto; padding: 32px; background: white; border: 1px solid #cbd5e1; border-radius: 12px; }
h1 { font-size: 26px; margin: 0 0 16px; } p { line-height: 1.5; }
label { display: block; margin: 24px 0 10px; } select { font: inherit; padding: 8px; width: 100%; }
button { margin-top: 24px; padding: 12px 20px; border: 0; border-radius: 6px; background: ${accent}; color: white; font: inherit; cursor: pointer; }
[role=status] { height: 24px; margin: 16px 0 0; color: #166534; }
</style></head><body><main><h1>Appearance settings</h1><p>Choose a theme and save it for the next visit.</p>
<label for="theme">Theme</label><select id="theme"><option value="light">Light</option><option value="dark">Dark</option></select>
<button type="button">Save settings</button><p role="status" aria-live="polite"></p></main>
<script>
const select = document.querySelector('select');
select.value = localStorage.getItem('theme') || 'light';
document.querySelector('button').addEventListener('click', () => {
  localStorage.setItem('theme', select.value);
  document.querySelector('[role=status]').textContent = 'Saved: ' + select.value;
});
</script></body></html>`;
  const server = createServer((request, response) => {
    if (request.url !== '/') { response.writeHead(404).end(); return; }
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }).end(html);
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())),
  };
}
