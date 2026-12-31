# reanimated.shell-matrix

The web page for the Shell-Matrix talker, a NUTS-family chat server revived for the browser.

Open it at https://jon.doblados.net/reanimated.shell-matrix/. To sign up, choose a callsign and a password, then type the 6-digit code sent to your email address.

- `public/` is the page. Every change to `main` is published to GitHub Pages.
- The talker itself runs on Cloudflare Workers. Its code is not in this repository.
- If the connection drops, the window turns red. With **Auto-reconnect** on (it starts off), the page tries up to 3 times, after 3, 10 and 30 seconds. People sign in again afterwards.
- The page finds the talker through the repository variable `TALKER_URL`.

The terminal display is [xterm.js](https://xtermjs.org/), under the MIT License (`public/vendor/xterm-LICENSE.txt`).
