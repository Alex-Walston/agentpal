// Adds and removes AgentPal's hooks in an agent's settings text. Runs inside the app; everything else in the file is kept as it was.
const OURS = 'agentpal-hook';
const EVENTS = {
  claude: [
    ['UserPromptSubmit', null, true], ['PreToolUse', 'AskUserQuestion|ExitPlanMode', true], ['PermissionRequest', '*', false],
    ['Notification', 'permission_prompt|elicitation_dialog|elicitation_url_dialog|agent_needs_input', true],
    ['PostToolUse', '*', true], ['PostToolUseFailure', '*', true], ['PostToolBatch', null, true],
    ['Stop', null, false], ['StopFailure', null, false], ['Interrupt', null, true], ['SessionEnd', null, false],
  ],
  codex: [
    ['UserPromptSubmit', null, true], ['PermissionRequest', '*', true], ['PostToolUse', '*', true],
    ['Stop', null, false], ['Interrupt', null, false], ['SessionEnd', null, false],
  ],
};
const isOurs = h => h && typeof h.command === 'string' && h.command.includes(OURS);

function read(text) {
  const d = text.trim() ? JSON.parse(text) : {};
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('not a settings object');
  if (d.hooks !== undefined && (typeof d.hooks !== 'object' || Array.isArray(d.hooks) || !d.hooks)) throw new Error('unexpected "hooks" value');
  return d;
}
function strip(d) {
  if (!d.hooks) return d;
  for (const e of Object.keys(d.hooks)) {
    if (!Array.isArray(d.hooks[e]) || !d.hooks[e].some(g => Array.isArray(g.hooks) && g.hooks.some(isOurs))) continue;
    d.hooks[e] = d.hooks[e].map(g => Array.isArray(g.hooks) ? { ...g, hooks: g.hooks.filter(h => !isOurs(h)) } : g).filter(g => !Array.isArray(g.hooks) || g.hooks.length);
    if (!d.hooks[e].length) delete d.hooks[e];
  }
  if (!Object.keys(d.hooks).length) delete d.hooks;
  return d;
}
const write = d => JSON.stringify(d, null, 2) + '\n';

function connected(text, agent) {
  try { const h = read(text).hooks || {}; return EVENTS[agent].every(([e]) => (h[e] || []).some(g => (g.hooks || []).some(isOurs))); } catch { return false; }
}
function connect(text, agent, helper) {
  const d = strip(read(text)), q = "'" + helper.replace(/'/g, `'\\''`) + "'";
  d.hooks = d.hooks || {};
  for (const [e, matcher, later] of EVENTS[agent]) {
    const quick = agent === 'codex' && (e === 'Interrupt' || e === 'SessionEnd');
    const hook = { type: 'command', command: `[ ! -x ${q} ] || ${q} ${agent}`, timeout: quick ? 1 : 5 };
    if (later) hook.async = true;
    (d.hooks[e] = d.hooks[e] || []).push(matcher ? { matcher, hooks: [hook] } : { hooks: [hook] });
  }
  return write(d);
}
function disconnect(text) { return write(strip(read(text))); }
