# CV site

`docs/index.html` is a single static page. It needs no build step.

## Cloudflare Pages

1. Open the Cloudflare dashboard, go to Workers & Pages, then Create, then Pages, then Connect to Git.
2. Pick the `DeveloperFromUkraine/DeveloperFromUkraine` repository and the `master` branch.
3. Build settings: framework preset `None`, build command empty, build output directory `docs`.
4. Save and deploy. The site appears at `https://<project-name>.pages.dev`.
5. Optional: under Custom domains, add your own domain (for example `kozlov.dev`).

Every push to `master` redeploys the site automatically.

## GitHub Pages (alternative)

1. Repository Settings, then Pages.
2. Source: Deploy from a branch. Branch `master`, folder `/docs`.
3. The site appears at `https://developerfromukraine.github.io/DeveloperFromUkraine/`.

## Editing

All work history lives in the `jobs` array near the bottom of `index.html`. Add a project to a job's `pr` list and the page and the project count update on their own.
