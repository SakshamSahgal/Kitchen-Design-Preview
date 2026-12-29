# Kitchen Studio

An interactive Three.js kitchen concept inside the original, unchanged room.
The website is entirely static: GitHub Pages does not need Python, npm packages,
a database, or a build framework to run it.

## Repository structure

```text
.github
  workflows
    pages.yml                 GitHub Pages deployment
scripts
  build-site.mjs              Validate scripts and package website assets
tests
  build-site.test.mjs         Packaging and failure-case tests
index.html                    Website entry point
viewer.js                     Rendering, cameras and room checks
layout.js                     Kitchen layout
cabinet-system.js             Cabinet geometry and lighting
interactions.js               Hover, click and animated controls
model-data.js                 Embedded original room model
workstation-sink.js            Sink model
three.min.js                  Vendored Three.js r128
OrbitControls.js              Camera controls
ColladaLoader.js              Room-model loader
THIRD_PARTY_NOTICES.txt        Vendored-library license
live_server.py                Optional local live-reload server
_site                         Generated website; ignored by Git
```

## Enable GitHub Pages

1. Commit and push this repository to GitHub.
2. In the GitHub repository, open **Settings > Pages** and set **Source** to
   **GitHub Actions**.
3. Open **Actions > Deploy Kitchen Studio to GitHub Pages** and choose
   **Run workflow** on the default branch. Later pushes to `master` or `main`
   deploy automatically when that branch is the repository's default branch.
4. Open the URL shown in the deployment or in **Settings > Pages**.

The workflow publishes only the generated `_site` artifact, not the Python
server, Git metadata, or repository tooling. Relative asset URLs support both
user sites and project sites under a repository subpath. No custom domain or
`CNAME` file is required.

Publishing makes the room model and its dimensions available to site visitors.

## Local preview

Open `index.html` directly, or run `python live_server.py` from this folder for
live reload at <http://127.0.0.1:8765/>.

To generate the same static files used by GitHub Pages, run:

```powershell
node --test
node scripts\build-site.mjs
```

This requires Node.js 24 and recreates only the generated `_site` directory.
The build checks that every referenced viewer script exists and parses before
copying the website files. There is no dependency-install step.

Hover to highlight fittings; click to operate doors, cabinets, the sliding
window and faucet. Use the lighting selector to switch between daylight and
evening. Local live reload is disabled automatically on GitHub Pages.

The layout is a design concept, not manufacturing or plumbing documentation.
