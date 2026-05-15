// =============================================
// IDEASPARK — AI key entered in UI, never in code
// =============================================

const modeLabels = {
  crazy:  { emoji: '🔥', name: 'Bat-Sh*t Crazy Mode' },
  cosmic: { emoji: '🛸', name: 'Out of This World Mode' },
  tested: { emoji: '✅', name: 'Tested & Unique Mode' },
  sneaky: { emoji: '🕵️', name: 'Sneaky Genius Mode' },
};

const modePrompts = {
  crazy: `You are IdeaSpark "Bat-Sh*t Crazy" mode. Generate ONE wild, audacious marketing campaign idea. Think Red Bull Stratos, Burger King Moldy Whopper. Don't be safe. Be memorable.`,
  cosmic: `You are IdeaSpark "Out of This World" mode. Generate ONE campaign idea so imaginative it feels alien. Think Airbnb Great Wall listing, brands in actual space. Push beyond the possible.`,
  tested: `You are IdeaSpark "Tested & Unique" mode. Generate ONE proven-concept but unconventional campaign. Think Dollar Shave Club video, Ice Bucket Challenge. Creative but converts.`,
  sneaky: `You are IdeaSpark "Sneaky Genius" mode. Generate ONE low-budget high-impact clever campaign. Think Wendy's Twitter roasts, guerrilla stunts. Smart beats expensive.`,
};

function getApiKey() { return localStorage.getItem('groq_api_key') || ''; }
function saveApiKey(k) { localStorage.setItem('groq_api_key', k.trim()); }

function openKeyModal() {
  document.getElementById('keyModal').style.display = 'flex';
  document.getElementById('keyInput').value = getApiKey();
}
function closeKeyModal() { document.getElementById('keyModal').style.display = 'none'; }
function saveKey() {
  const val = document.getElementById('keyInput').value.trim();
  if (!val) { alert('Please enter a valid key.'); return; }
  saveApiKey(val);
  closeKeyModal();
  updateKeyStatus();
}
function updateKeyStatus() {
  const indicator = document.getElementById('keyStatus');
  if (getApiKey()) {
    indicator.textContent = '🔑 Key saved';
    indicator.style.color = 'var(--green)';
  } else {
    indicator.textContent = '⚠️ No API key — click to add';
    indicator.style.color = 'var(--orange)';
  }
}

document.querySelectorAll('input[name="ideaMode"]').forEach(radio => {
  radio.addEventListener('change', () => {
    const m = radio.value;
    document.getElementById('modeEmoji').textContent = modeLabels[m].emoji;
    document.getElementById('modeName').textContent = modeLabels[m].name;
  });
});

let conversationHistory = [];

async function sendMessage() {
  const apiKey = getApiKey();
  if (!apiKey) { openKeyModal(); return; }

  const input = document.getElementById('userInput');
  const sendBtn = document.getElementById('sendBtn');
  const text = input.value.trim();
  if (!text) return;

  const mode = document.querySelector('input[name="ideaMode"]:checked').value;
  appendMessage('user', text);
  input.value = '';
  sendBtn.disabled = true;
  conversationHistory.push({ role: 'user', content: text });
  const typingEl = showTyping();

  const system = `${modePrompts[mode]}

Format your response as:
**[CAMPAIGN NAME]**
**The Big Idea:** 2-3 punchy sentences
**How It Works:** 3-5 bullet steps
**Why It Works:** The psychology
**Budget Estimate:** Low/Medium/High + range
**Viral Potential:** [X/10] — one sentence
**Execution Timeline:** Quick wins vs long play

Be exciting and direct. After the idea, ask if they want a variation or details.`;

  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 1000,
        messages: [{ role: 'system', content: system }, ...conversationHistory],
      }),
    });
    const data = await res.json();
    typingEl.remove();
    if (data.error) { appendMessage('bot', `⚠️ ${data.error.message}`); sendBtn.disabled = false; return; }
    const reply = data.choices?.[0]?.message?.content || 'Something went wrong.';
    conversationHistory.push({ role: 'assistant', content: reply });
    appendFormattedBotMessage(reply);
  } catch (err) {
    typingEl.remove();
    appendMessage('bot', '⚠️ Request failed. Check your API key.');
  }

  sendBtn.disabled = false;
  document.getElementById('chatMessages').scrollTop = 9999;
}

function appendMessage(role, text) {
  const msgs = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  div.innerHTML = `<div class="chat-avatar">${role === 'bot' ? '⚡' : '👤'}</div><div class="chat-bubble">${text.replace(/</g,'&lt;').replace(/\n/g,'<br/>')}</div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function appendFormattedBotMessage(text) {
  const msgs = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'chat-msg bot';
  const scoreMatch = text.match(/Viral Potential[:\s]*\[?(\d+)\/10\]?/i);
  const score = scoreMatch ? parseInt(scoreMatch[1]) : null;
  let html = text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n\n/g, '<br/><br/>')
    .replace(/\n- /g, '<br/>• ')
    .replace(/\n/g, '<br/>');
  if (score !== null) {
    html += `<div class="viral-score" style="margin-top:1rem;display:flex;align-items:center;gap:.5rem;">
      <span style="font-size:.72rem;color:var(--text-muted);font-family:Space Mono,monospace;text-transform:uppercase;">Viral</span>
      <div class="score-bar" style="flex:1;height:6px;background:rgba(255,255,255,.08);border-radius:99px;overflow:hidden;">
        <div class="score-fill" data-target="${(score/10)*100}" style="width:0%;height:100%;background:linear-gradient(90deg,var(--cyan),var(--electric));border-radius:99px;transition:width 1s ease;"></div>
      </div>
      <span style="font-family:Space Mono,monospace;font-size:.85rem;color:var(--cyan);">${score}/10</span>
    </div>`;
  }
  div.innerHTML = `<div class="chat-avatar">⚡</div><div class="chat-bubble">${html}</div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  if (score !== null) setTimeout(() => { const f = div.querySelector('.score-fill'); if(f) f.style.width = f.dataset.target+'%'; }, 200);
}

function showTyping() {
  const msgs = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'chat-msg bot';
  div.innerHTML = `<div class="chat-avatar">⚡</div><div class="chat-bubble"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return div;
}

document.getElementById('userInput').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});

window.addEventListener('scroll', () => {
  document.querySelector('.header').style.borderBottomColor = window.scrollY > 50 ? 'rgba(0,245,212,0.2)' : 'rgba(0,245,212,0.12)';
});

updateKeyStatus();
