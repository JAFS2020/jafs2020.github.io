# 1. Publish the portfolio as static files

**Decision:** serve the site from GitHub Pages with no backend. The payment demo runs in the browser.

**Why:** it is free, needs no card, and leaves no server or data to attack.

**Cost:** visitors see a model, not the deployed services. The service repositories must prove the real behaviour with automated tests.
