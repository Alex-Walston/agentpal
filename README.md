# AgentPal

A small animal that sits on your Mac's screen and tells you when your AI agents are done, need your approval or have a question. Works with Claude Code and Codex.

- **Agent mode:** it stays where you put it and shows a bubble when an agent needs you. Click the bubble to go to that agent's app.
- **Cursor mode:** it follows your pointer. Clicks pass straight through it.
- **Customize:** change the animal, fur, eyes and markings, or make your own.
- **While working:** it types, plays with yarn, chases its tail, kneads or watches a fish while an agent works.

Everything stays on your Mac. Agents reach the app through a private socket, not the network.

## Build

Needs macOS 14 or later on Apple silicon, and Apple's Command Line Tools.

```bash
./build.sh
open build/AgentPal.app
```

Right-click the animal, or use the menu bar icon, and connect your agents under **Connected agents**. This adds hooks to `~/.claude/settings.json` and `~/.codex/hooks.json`, and turning an agent off removes them again. Codex asks you to approve its hooks before they run.

## Layout

- `src/`: the Mac app, in Swift
- `web/`: the animal and the customizer window. `rig.js` holds the skeleton, the animations and the drawing.
- `hook.c`: the small command that agents run to pass an event on
