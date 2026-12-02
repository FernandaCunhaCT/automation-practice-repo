---
name: start-server
description: Start, check, restart or stop the Automation Playground website (http://localhost:4400). Use when the user types /start-server or asks to start, run, open, restart or stop the site or server.
---

# Start the Automation Playground

The user is probably a beginner: keep messages short and in plain language.

1. **Already running?** `curl -s -o /dev/null -w "%{http_code}" http://localhost:4400/login`.
   If it prints `200`, the site is already up: skip to step 4.
2. **Ready to run?** If `node_modules` is missing or `node -v` is below v24, follow `.claude/skills/setup/SKILL.md` first.
   (If Node was installed with nvm, load it first: `export NVM_DIR="$HOME/.nvm"; . "$NVM_DIR/nvm.sh"; nvm use 24 >/dev/null;`.)
3. **Start it** in the background so the conversation can continue: run `npm start` from the project root as a
   background command. Wait until the log prints `Automation Playground running at http://localhost:4400`
   (or check the URL from step 1 again until it returns 200, up to ~15 seconds).
   - "Port already in use" / `EADDRINUSE`: something else uses port 4400. Run `npm run doctor` to see what,
     tell the user, and offer to start on another port with `PORT=4500 npm start`. Do not stop other programs
     without asking.
4. **Tell the user:**
   - Open **http://localhost:4400** in your browser (open it in the browser pane if one is available).
   - Log in with `standard_user` / `practice123`.
   - The data resets every time the server restarts, or with **Reset all data** on the Dashboard.

## Stop or restart
- **Stop:** stop the background command you started. If the server was started in a terminal, press **Ctrl + C** there
  (Ctrl, not Cmd, on Mac too).
- **Restart:** stop it, then start it again (step 3). Useful after changing files in `server/`.

Tests don't need the site started first: `npm test` starts it automatically, or reuses it if it's already running.
