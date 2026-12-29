# Contributing · 参与维护

Corrections from teachers, chemists and visitors are welcome in English or Chinese. A useful report names one element or experiment, gives the view and time, and describes what you expected. Link to the publication or source page for scientific corrections. Remove personal details before posting.

欢迎用中文或英文提出修正。请告诉我们具体展项、观察角度、时间点、操作步骤和预期现象。科学纠错请附上可核对的出处。提交前请删去个人信息，不要上传未获授权的素材。

## Local development

Use Node.js 24.12+ and npm. Chrome with WebGL 2 and H.264 playback is recommended. If Chrome is outside the default installation path, point `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its executable. The test suite runs a muted browser and checks audio buffers.

```sh
npm ci
npm run dev          # edit the museum at http://127.0.0.1:5482/
```

Build in a clean checkout. Keep your own files out of generated directories. The site build replaces `publish/`. Preview it from a separate terminal if needed.

```sh
npm run build
npm test
npm run test:browser
npm run preview      # http://127.0.0.1:5398/
```

| Area | Entry point |
| --- | --- |
| Museum interaction and routes | [src/main.js](src/main.js) |
| Objects and materials | [src/models](src/models) |
| Experiment registry and timeline | [src/experiments/index.js](src/experiments/index.js) · [src/theatre.js](src/theatre.js) |
| English, Chinese and the element records | [src/i18n](src/i18n) · [src/data](src/data) |
| Site and shared routes | [site](site) · [scripts/site.mjs](scripts/site.mjs) |
| Reference review | [Sources](docs/ASSETS.md) · [verification](tests/verify.mjs) |
| Recorded demos | [Film tools](tools/film/README.md) · [artboards](tools/plates) |

Use `npm run build:web` to update the museum in `dist/`, `npm run build:site` to copy that museum and regenerate the homepage, or `npm run build:offline` for the self-contained file. Set `SITE_URL` to your static site's base URL including the project path before generating share metadata. The default points to the official Pages URL.

To update artwork, start `npm run dev` in another terminal and run `npm run press:render`. Rebuild the website, start `npm run preview` and run `npm run press:images` in a separate terminal. These commands replace tracked exports. Inspect both languages and retain the simulation and flash labels. Rebuild the site once more to include the updated covers.

## Before a pull request

1. Describe the observed difference and how to reproduce it. Keep simultaneous changes to camera, timing and material parameters easy to compare.
2. Check light and dark modes, both languages and a narrow viewport. For animation changes, include a still or a short muted clip with a timestamp. Flag bright flashes.
3. For new media, follow the [inventory review](docs/ASSETS.md). Submit a source link for review before adding a large file. Record edits, author, source, terms and relevant time intervals. `npm run audit` checks the local inventory. `npm audit` checks dependencies against the npm registry.
4. Run the commands above. Report missing environments honestly. A simulated screen size only checks layout. Never include credentials, private paths or personal information.

## Maintainer release

From 15.4.0 the maintainer must complete [enterprise archival and download verification](docs/ARCHIVING.md) for every version. Keep local artifacts and all earlier versions. Public CI builds do not have drive access. See [AGENTS.md](AGENTS.md).

- Update the version in the npm manifest and lockfile, release notes, changelog and evidence. Run `npm run build` and both test commands from a clean checkout. `npm run bundle` needs Git and Python 3.10+. It reads tracked files plus the generated website and single file, rejects dirty tracked or untracked inputs, verifies each ZIP entry, and writes four archives and SHA-256 sums to `release/`. Preserve prior files before rebuilding a version.
- The [Museum workflow](.github/workflows/museum.yml) verifies pushes and pull requests. Under **Actions → Museum → Run workflow** on main, select site deployment, draft preparation or both. Set Pages to **GitHub Actions** for deployment. Publication of a draft is a separate maintainer action. Check the target revision and the four digests before publishing. Redeploy a reviewed revert to roll back. Never replace an existing release archive silently.
- 维护者须先核对版本、授权和实测记录。手动运行工作流时可分别选择网站部署和生成草稿。发布前核对提交、四份校验值以及断网播放。修正已发布版本请另发补丁版，保留原包。
