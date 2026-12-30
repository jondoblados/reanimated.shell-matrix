# reanimated.shell-matrix

The web page for the Shell-Matrix talker, a NUTS-family chat server revived for the browser.

Open it at https://jon.doblados.net/reanimated.shell-matrix/. You need an access code to connect.

- `public/` is the page. Every change to `main` is published to GitHub Pages.
- The talker itself runs on Cloudflare Workers. Its code is not in this repository.
- The page finds the talker through the repository variable `TALKER_URL`.

The terminal display is [xterm.js](https://xtermjs.org/), under the MIT License (`public/vendor/xterm-LICENSE.txt`).
