# Pod kickoff time pickers

One page per pod: `sales`, `volunteer`, `programs` and `directory`, each at `/kickoffs/<pod>`.
People add their name and tap every time they can make. The page shows which time is ahead.

- **Change the times:** edit `config.js`. Times are Eastern.
- **Where picks go:** a Google Sheet, through `apps-script.gs`. Its web app URL goes in `endpoint` in `config.js`.
- **Who can see them:** the pages are public, so anyone with a link can see the names and picks for that pod.
