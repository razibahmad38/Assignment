const KEY = 'roshnibottle-v1';
const CRIT = {demand:'Market demand', profit:'Profit potential', cost:'Low cost', unique:'Uniqueness', risk:'Low risk'};
const STAGES = ['Idea generation','Screening','Concept development','Commercial feasibility','Product development','Test marketing','Commercialization'];
const NUMS = {price:'Your price (Rs)', rival:"Competitor's price (Rs)", variable:'Variable cost per unit (Rs)', fixed:'Fixed costs (Rs)', units:'Expected units sold'};
const FACTORS = {Internal:['Production cost','Profit objective','Brand positioning','Product life cycle stage'], External:['Competitor prices','Customer demand','Inflation and economy','Government taxes and rules']};
const CHANNELS = {Direct:'Sell from your own website, social pages and campus stalls. Higher margin and direct feedback, but limited reach.', Indirect:'Sell through kitchenware shops and online marketplaces. Wider reach, but they take a margin.', Dual:'Sell both ways. Good reach and feedback, but keep prices consistent to avoid channel conflict.'};
const idea = (name, desc, s) => ({id: crypto.randomUUID?.() || String(Math.random()), name, desc, scores: Object.fromEntries(Object.keys(CRIT).map((k,i) => [k, s[i]]))});
const sample = () => ({
  ideas: [idea('RoshniBottle','Solar bottle cap that turns a water bottle into a lantern during power cuts',[8,7,8,6,6]),
          idea('Helmet drying stand','Dries sweaty motorbike helmets between rides',[6,6,6,7,7])],
  weights: {demand:30, profit:25, cost:15, unique:20, risk:10},
  stage: 2, nums: {price:700, rival:900, variable:400, fixed:120000, units:600},
  factors: [], channel: 'Dual'
});
let data;
try { data = JSON.parse(localStorage.getItem(KEY)) || sample(); } catch { data = sample(); }
let editing = null;

const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rs = n => 'Rs ' + Math.round(n).toLocaleString('en-PK');
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { alert('Could not save in this browser.'); } };
const score = i => {
  const total = Object.values(data.weights).reduce((a,b) => a + b, 0);
  return total ? Object.keys(CRIT).reduce((a,k) => a + i.scores[k] * data.weights[k], 0) / total : 0;
};
const ranked = () => [...data.ideas].sort((a,b) => score(b) - score(a));
const field = (label, value, attr) => `<label>${label}<input type="number" min="0" value="${value}" ${attr}></label>`;
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));

function renderIdeas() {
  $('list').innerHTML = ranked().map((i,n) => `<article class="idea">
    <h4>#${n+1} ${esc(i.name)}: ${score(i).toFixed(2)} / 10</h4><p>${esc(i.desc)}</p>
    <div class="grid">${Object.keys(CRIT).map(k => field(CRIT[k], i.scores[k], `max="10" data-id="${i.id}" data-score="${k}"`)).join('')}</div>
    <button data-edit="${i.id}">Edit</button> <button data-del="${i.id}">Delete</button></article>`).join('') || '<p>No ideas yet. Add one above.</p>';
}

function renderPricing() {
  const {price, rival, variable, fixed, units} = data.nums;
  $('slide').max = Math.max(3000, Math.ceil(price * 1.5)); $('slide').value = price;
  const margin = price - variable;
  const be = margin > 0 ? Math.ceil(fixed / margin) : null;
  const gap = rival ? (price - rival) / rival * 100 : 0;
  const profit = margin * units - fixed;
  const text = `Your price is ${Math.abs(gap).toFixed(1)}% ${gap < 0 ? 'below' : 'above'} the competitor. Margin per unit: ${rs(margin)}. ` +
    (be === null ? 'You cannot break even: price must be higher than variable cost.' : `Break-even: ${be} units (${rs(be * price)}). `) +
    `${profit < 0 ? 'Loss' : 'Profit'} at ${units} units: ${rs(Math.abs(profit))}.`;
  $('result').textContent = text;

  const maxU = Math.max(units, (be || 0) * 1.5, 10);
  const maxY = Math.max(price * maxU, fixed + variable * maxU, 1);
  const x = u => 60 + u / maxU * 320, y = v => 210 - v / maxY * 190;
  const line = (a, b, color) => `<line x1="${x(0)}" y1="${y(a)}" x2="${x(maxU)}" y2="${y(b)}" stroke="${color}" stroke-width="3"/>`;
  $('chart').innerHTML = `<path d="M60 20V210H380" fill="none" stroke="#777"/>
    ${line(fixed, fixed + variable * maxU, '#c0392b')}${line(0, price * maxU, '#1e8449')}
    <text x="2" y="16">${rs(maxY)}</text><text x="380" y="225" text-anchor="end">${Math.round(maxU)} units</text>` +
    (be === null ? '' : `<circle cx="${x(be)}" cy="${y(be * price)}" r="5"/><text x="${x(be)}" y="236" text-anchor="middle">Break-even ${be}</text>`);
  return text;
}

function render() {
  const text = renderPricing();
  $('track').innerHTML = STAGES.map((s,n) => `<li class="${n < data.stage ? 'done' : n === data.stage ? 'now' : ''}"><button data-stage="${n}">${n+1}. ${s}${n < data.stage ? ' (done)' : n === data.stage ? ' (current)' : ''}</button></li>`).join('');
  $('channelInfo').textContent = CHANNELS[data.channel];
  const top = ranked()[0];
  const chosen = Object.entries(FACTORS).map(([g,list]) => `<p><b>${g} factors:</b> ${list.filter(f => data.factors.includes(f)).join(', ') || 'none selected'}</p>`).join('');
  $('sum').innerHTML = (top ? `<h3>${esc(top.name)} (score ${score(top).toFixed(2)} / 10)</h3><p>${esc(top.desc)}</p>` : '<p>No ideas yet.</p>') +
    `<p><b>Stage:</b> ${STAGES[data.stage]}</p><p><b>Price:</b> ${rs(data.nums.price)}. <b>Competitor:</b> ${rs(data.nums.rival)}.</p><p>${text}</p>${chosen}
    <p><b>Distribution:</b> ${data.channel}. ${CHANNELS[data.channel]}</p>
    <p><b>Idea ranking:</b> ${ranked().map(i => `${esc(i.name)} (${score(i).toFixed(2)})`).join(', ')}</p>`;
}
const update = () => { store(); render(); };

function init() {
  $('weights').innerHTML = Object.keys(CRIT).map(k => field(CRIT[k] + ' weight', data.weights[k], `data-weight="${k}"`)).join('');
  $('nums').innerHTML = Object.keys(NUMS).map(k => field(NUMS[k], data.nums[k], `data-num="${k}"`)).join('');
  $('factors').innerHTML = Object.entries(FACTORS).map(([g,list]) => `<fieldset><legend>${g}</legend>${list.map(f => `<label style="display:block"><input type="checkbox" value="${f}" ${data.factors.includes(f) ? 'checked' : ''}> ${f}</label>`).join('')}</fieldset>`).join('');
  $('channel').value = data.channel;
  renderIdeas(); render();
}

document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.score) { data.ideas.find(i => i.id === d.id).scores[d.score] = clamp(t.value, 1, 10); renderIdeas(); }
  else if (d.weight) { data.weights[d.weight] = t.value = clamp(t.value, 0, 100); renderIdeas(); }
  else if (d.num) data.nums[d.num] = t.value = clamp(t.value, 0, 1e9);
  else if (t.type === 'checkbox') data.factors = [...document.querySelectorAll('#factors :checked')].map(c => c.value);
  else if (t.id === 'channel') data.channel = t.value;
  else return;
  update();
});

document.addEventListener('click', e => {
  const d = e.target.dataset;
  if (d.stage) data.stage = Number(d.stage);
  else if (d.del && confirm('Delete this idea?')) {
    data.ideas = data.ideas.filter(i => i.id !== d.del);
    if (editing === d.del) { editing = null; $('ideaForm').reset(); $('save').textContent = 'Add idea'; }
    renderIdeas();
  } else if (d.edit) {
    const i = data.ideas.find(i => i.id === d.edit);
    editing = i.id; $('name').value = i.name; $('desc').value = i.desc; $('save').textContent = 'Save changes'; $('name').focus();
    return;
  } else return;
  update();
});

$('ideaForm').onsubmit = e => {
  e.preventDefault();
  const name = $('name').value.trim(), desc = $('desc').value.trim();
  if (!name) return;
  if (editing) Object.assign(data.ideas.find(i => i.id === editing), {name, desc});
  else data.ideas.push(idea(name, desc, [5,5,5,5,5]));
  editing = null; e.target.reset(); $('save').textContent = 'Add idea';
  renderIdeas(); update();
};
$('export').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], {type:'application/json'}));
  a.download = 'roshnibottle-plan.json'; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('print').onclick = () => print();
$('reset').onclick = () => { if (confirm('Replace your data with the sample?')) { data = sample(); store(); init(); } };
init();

$('slide').oninput = e => {
  data.nums.price = Number(e.target.value);
  document.querySelector('[data-num="price"]').value = data.nums.price;
  update();
};
$('power').onclick = () => {
  const off = $('room').classList.toggle('off');
  $('power').textContent = off ? 'Bring the power back' : 'Start load-shedding';
  $('power').setAttribute('aria-pressed', off);
  $('glow').textContent = off ? 'Power is out. Your water bottle is now a lantern.' : 'Lights are on. The cap is off.';
};
