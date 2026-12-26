# AgentPal

A small animal that lives on your Mac's screen and tells you when your AI agents are done, need your approval or have a question. It works with Claude Code and Codex.

![Huey, a grey cat with green eyes and white socks, with a bubble that says Claude needs your OK](docs/hero.png)

## What it does

![Three cats with bubbles: one asks for approval, one says Claude is done, one has a question from Codex](docs/alerts.png)

- **Tells you what needs you.** A bubble shows which agent it is and what it wants. Click it to go to that agent's app.
- **Agent mode:** it stays where you put it. Drag it anywhere.
- **Cursor mode:** it follows your pointer and reaches for it when you click. Clicks pass straight through it.
- **Stays on your Mac.** Agents reach the app through a private socket, not the network.

## While your agents work

Each kind of animal keeps busy in its own way. Pick one under **While working**, or leave it on **Surprise me**.

**Cats** play with yarn, chase their tails, knead a cushion and watch the fish.

![A grey cat playing with yarn, chasing its tail, kneading, watching a fish bowl and typing](docs/cat.gif)

**Dogs** all bounce a ball, dig, chew a bone, follow a butterfly and chase their tails.

![A puppy bouncing a tennis ball, digging, chewing a bone, watching a butterfly and chasing its tail](docs/puppy.gif)

Each breed also has its own two: a pug eats a doughnut or dozes off, a husky howls at the moon or watches the snow, a corgi catches a frisbee or dances, a dalmatian mans the fire hydrant or snaps at bubbles, and a dachshund slurps sausages or lies in a bun.

![A pug eating a doughnut, a husky howling at the moon, a corgi catching a frisbee, a dalmatian in a fire helmet by a hydrant and a dachshund eating a string of sausages](docs/dogs.gif)

**Bunnies** eat carrots, hop, grow more carrots and paint eggs.

![A bunny eating a carrot, hopping, growing a carrot, painting an egg and typing](docs/bunny.gif)

**Hamsters** run in a wheel, stuff their cheeks with seeds and roll around in a ball. **Birds** sing, swing and take a bath.

![A hamster in a wheel, a hamster eating sunflower seeds, a bird on a swing, a bird in a bird bath and a bird singing](docs/small.gif)

**Alligators** do barrel rolls, pop balloons, let a little bird clean their teeth and sneak up on a rubber duck. **Geckos** catch flies, climb, shelter from the rain and lick their own eyes.

![An alligator with a small bird cleaning its teeth, an alligator popping balloons, and a gecko catching a fly, climbing a tree and sheltering under a leaf](docs/reptiles.gif)

**Capybaras** soak in a hot spring, let birds sit on them and eat watermelon. **Wombats** dig burrows, stack cubes and munch grass.

![A capybara in a hot spring with an orange on its head, a capybara with two birds on it, a capybara eating watermelon, a wombat digging a burrow and a wombat stacking brown cubes](docs/wild.gif)

**Frogs** hop between lily pads, croak and play the banjo. **Axolotls** swim in a tank, blow bubbles and float in a pool ring.

![A frog hopping between lily pads, a frog playing the banjo, a frog croaking, an axolotl swimming in a tank and an axolotl blowing a bubble](docs/pond.gif)

## Make it yours

![Nineteen animals: four cats, a bunny, a puppy, a pug, a husky, a corgi, a dalmatian, a dachshund, a hamster, a bird, an alligator, a gecko, a capybara, a wombat, a frog and an axolotl](docs/animals.png)

Start from one of these or make your own. Choose the colours and give it a name. Each kind has its own options too, such as a pug's bow tie, a husky's odd eyes, a dachshund's jumper, a bird's crest, an alligator's sunglasses, a gecko's chubby tail, a wombat's digging helmet, a frog's crown or the colour of an axolotl's gills. The menu bar icon turns into a silhouette of the animal you pick.

![A black pug with a yellow bow tie, a brown husky with odd eyes, a dachshund in a green jumper and hat, a yellow bird with a crest, a blue alligator in sunglasses, a mint gecko with red spots, a capybara with an orange on its head, a grey wombat in a yellow helmet, a blue frog with a crown and a dark axolotl with purple gills](docs/looks.png)

![The customizer window, with Huey on the left and his colours and markings on the right](docs/customize.png)

## Install

You need a Mac with Apple silicon, macOS 14 or later, and Apple's Command Line Tools (`xcode-select --install`).

```bash
./build.sh
cp -R build/AgentPal.app /Applications/
open /Applications/AgentPal.app
```

Then right-click the animal, or use its menu bar icon, and choose your agents under **Connected agents**. This adds hooks to `~/.claude/settings.json` and `~/.codex/hooks.json`. Turning an agent off removes them again.

Codex only runs hooks you have approved. In the ChatGPT app, go to Settings, then Hooks. In a terminal, type `/hooks`.

## What's in here

| | |
|---|---|
| `src/` | The Mac app, in Swift |
| `web/rig.js` | The animals: bodies, markings, shared animations and drawing |
| `web/zoo.js` | The animations that belong to one kind of animal, and their props |
| `web/pet.*` | How the animal behaves on your screen |
| `web/studio.*` | The customizer |
| `hook.c` | The small command your agents run to pass an event on |

## Credit

AgentPal was inspired by **[Cat cursor](https://www.catcursor.space/)** by **Bitan** ([@bitan_builds](https://x.com/bitan_builds)). The idea of a little cat that follows your pointer, and many of its moves, started there. If you like this, [try the original](https://cat-cursor-xi.vercel.app/).

The Cat cursor name, app and artwork belong to Bitan. AgentPal is a separate project with its own code and drawings, and Bitan has not endorsed it.

## License

[MIT](LICENSE)
