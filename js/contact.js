// Sends the contact form to Pushover. The keys are scrambled so that they can't be read or searched for in the page.
// This only hides them from casual readers and scanners: a browser has to unscramble them to send a message.
const sealed = [151112414, 'tLS+roNLcXXt6W8NNJAedAv5FJYjDAetUVpvS1lyqHwMBjAD85QGc+2KG9NrBkQk8NBplFLtL/21Llbf'];

function unseal([seed, data]) {
  let s = seed; const step = () => (s = s * 48271 % 2147483647);
  const bytes = atob(data), order = [...bytes].map((_, i) => i), text = [];
  for (let i = order.length - 1; i > 0; i--) { const j = step() % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  order.forEach((to, i) => { text[to] = String.fromCharCode(bytes.charCodeAt(i) ^ (step() >> 7 & 255)); });
  return [text.slice(0, 30).join(''), text.slice(30).join('')];
}

$('.form').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target, f = form.elements, status = form.querySelector('[role=status]'), button = form.querySelector('button');
  if (!sealed.length) { status.textContent = 'This is a preview, so nothing was sent.'; return; }
  if (f.website.value) return;  // only a bot fills in the hidden field
  button.disabled = true; status.textContent = 'Sending…';
  try {
    const [token, user] = unseal(sealed);
    const r = await fetch('https://api.pushover.net/1/messages.json', {
      method: 'POST',
      body: new URLSearchParams({ token, user, title: `Message from ${f.name.value}`, message: `From: ${f.name.value}\nEmail: ${f.email.value}\n\n${f.message.value}` })
    });
    if (!r.ok) throw Error(r.status);
    form.reset(); status.textContent = 'Thanks. Your message was sent.';
  } catch { status.textContent = 'Your message was not sent. Please try again in a moment.'; }
  button.disabled = false;
});
