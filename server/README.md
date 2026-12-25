# Online play server (free)

Online play ("👥 Online" in the game) needs a small server that passes messages between players. It runs on **Cloudflare Workers' free plan**, with no credit card. You set it up once and then it runs on its own.

## What it enforces (on the server, so a modified game cannot get round it)

- At most **100 people online** at once, across the public world and all private rooms.
- At most **20 people in each era** of a room. The game also refuses to travel into a full era while you are online.
- **No typing anywhere.** Names are made from fixed word lists (`js/words.js`): a friendly word, an Earth-history creature, and a number. The server rebuilds each name from list positions and never accepts text. Numbers that are known hate or sexual codes are not offered.
- **Chat is 10 fixed phrases** with fixed emoji. The server only accepts the phrase number.
- **Room codes** use consonants and digits only, so they cannot spell words.
- Players can **hide** anyone, along with their messages, on their own screen.
- Nothing about players is stored. Only the room's messages pass through, and only to people in the same room.

## Put it online (once, about 10 minutes, any computer)

1. Make a free account at <https://dash.cloudflare.com/sign-up>.
2. Install **Node.js** (the LTS version) from <https://nodejs.org>. It works on Windows, macOS and Linux.
3. Open a terminal (Windows: PowerShell; macOS: Terminal; Linux: any terminal) in this `server` folder and run:
   ```
   npm install
   npx wrangler login
   npx wrangler deploy
   ```
   `wrangler login` opens your browser to approve access. `wrangler deploy` prints an address like `https://eot2-rooms.your-name.workers.dev`.
4. Open `js/mp-config.js` and put the address in, starting with **wss://** instead of https://:
   ```js
   export const MP_SERVER = 'wss://eot2-rooms.your-name.workers.dev';
   ```
5. Upload the changed `js/mp-config.js` to GitHub. The **👥 Online** button now appears in the game.

If you host the game somewhere other than `rajat-ed.github.io`, add that address to `ALLOWED_ORIGINS` in `wrangler.toml` and run `npx wrangler deploy` again.

## How much the free plan covers

Each moving player sends about two small messages a second, and none when standing still. Cloudflare counts 20 incoming WebSocket messages as one request, and the free plan allows 100,000 requests a day. That is roughly 100 players moving non-stop for over two hours, and much more in normal play. If the daily limit is reached, online play stops until midnight UTC; the game itself keeps working offline.

## Testing on your own computer

```
npx wrangler dev --port 8787
```
Then open the game with `?mp=ws://127.0.0.1:8787` added to its address, for example `http://localhost:8765/index.html?mp=ws://127.0.0.1:8787`.
