# Cloud Office

**A 2.5D office where AI staff take tasks from a boss, get reviewed, and hand you finished results.**
Bring your own API key (Claude, OpenAI, Gemini, or any OpenAI-compatible server) or try the built-in demo with no key at all.

[한국어 README](README.ko.md)

![Cloud Office](docs/office.png)

![A task moving through the office](docs/demo.gif)

## What it does

- **A living office floor.** Departments are rooms separated by partition walls. Cloud-shaped staff sit at their desks, type while they work, doze on a break, and leave an empty chair when they are off. The windows follow your local time: morning, day, sunset and night.
- **Boss → staff → review → results.** You give the boss a task. The boss picks the right person, an envelope flies to their desk, they write the answer, a reviewer checks it (and can send it back once for changes), and the finished paper comes out of the printer into **Results**.
- **Assign to each, in parallel.** Give different people different tasks in one go. Up to three tasks run at the same time; if someone already has a task, the next one waits for them. Each task can be stopped on its own.
- **Any AI, per person.** Connect Claude, OpenAI, Gemini, or a local/OpenAI-compatible server such as Ollama or LM Studio. Each staff member can use a different AI, so a Claude writer can be reviewed by an OpenAI or Gemini reviewer.
- **Results you can keep.** Every result can be copied, saved as Markdown, or saved as a PDF from the print dialog.
- **Fully editable.** Add, rename, recolor, reorder and delete departments and staff. Mark a room as the boss office or the review department.
- **Claude Code export.** Download your whole staff as Claude Code subagent files (`.claude/agents/*.md`) plus a `CLAUDE.md` with the boss rules.
- **Six languages.** English, 한국어, 日本語, 简体中文, Português (Brasil) and Bahasa Indonesia. The page opens in your browser's language, and the sample office, demo answers and AI instructions follow it. Besides English, these cover the largest developer communities on GitHub (China, Brazil, Japan, Indonesia; see [Octoverse](https://github.blog/news-insights/octoverse/octoverse-commits-pushes-reach-new-highs-in-2026-as-developers-build-with-agents/)).
- **No server, no build.** Plain HTML, CSS and JavaScript. Everything is stored in your browser.

![Assign to each: three tasks at once](docs/assign-each.png)

| Click a staff member | Results | AI connections |
| --- | --- | --- |
| ![Staff card](docs/staff-card.png) | ![Result viewer](docs/result.png) | ![AI connections](docs/ai-connections.png) |

## Deploy on GitHub Pages

1. Create a new repository on GitHub (for example `cloud-office`). Make it **Public** if you are on a free plan.
2. Upload **the contents of this folder** so that `index.html` sits at the top level of the repository, next to the `assets` and `docs` folders. Do not upload the zip file itself.
   - In the browser: **Add file → Upload files**, drag everything in, then **Commit changes**.
   - Or with git:
     ```bash
     git init
     git add .
     git commit -m "Cloud Office"
     git branch -M main
     git remote add origin https://github.com/<your-account>/cloud-office.git
     git push -u origin main
     ```
3. Open **Settings → Pages**. Under **Build and deployment**, set **Source** to **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
4. After a minute or two the site is live at `https://<your-account>.github.io/cloud-office/`.

You can also just open `index.html` in a browser on your own computer.

## How to use it

1. **Try the demo.** Click one of the example tasks in the **Activity** tab, then **Assign**. Watch the boss route it, the staff work, and the reviewer approve it. Demo answers are placeholders that show the flow.
2. **Connect an AI.** Click **AI connections** (top right), paste an API key, check the model name, and press **Test**. Then pick that AI as the default for the boss and staff. You can pick a different AI for the review department.
3. **Give real tasks.** Type a task and press **Assign** (or Ctrl/⌘+Enter). Leave **Assign to** on *Let the boss decide*, or pick a person yourself.
   - To hand out several tasks at once, switch to **Assign to each**, pick a person for each row, write their task, and press **Assign all**. You can also click someone in the office and choose *Give this person a task* to add a row for them.
4. **Open results.** The **Results** tab keeps finished work. Open one to copy it, save it as Markdown, or save it as a PDF.
5. **Make it yours.** In the **Edit** tab, rename the company (click the title), add departments and staff, change colors, and choose which AI each person uses.
6. **Use with Claude Code (optional).** Click **Download staff files**, unzip, open a terminal in that folder and run `claude`. Type `/agents` to see your staff.

### Default model names

| Provider | Default model | Where to check |
| --- | --- | --- |
| Claude (Anthropic) | `claude-sonnet-5-5` | [Claude models](https://docs.claude.com/en/docs/about-claude/models/overview) |
| OpenAI (Responses API) | `gpt-6.2-sol` | [OpenAI models](https://developers.openai.com/api/docs/models) |
| Google Gemini | `gemini-3.8-flash` | [Gemini models](https://ai.google.dev/gemini-api/docs/models) |
| OpenAI-compatible | you type it | your server's docs |

Model names change over time. If a call fails with "model not found", copy a current name from the provider's list into the **Model name** box.

## Privacy and costs

- **Your key never touches this site.** Requests go straight from your browser to the provider you chose. The GitHub Pages site only serves static files.
- **Keys are kept in memory by default** and disappear when you reload. Turn on *Remember keys in this browser* only on your own computer.
- **Visitors bring their own keys.** If you share your Pages link, nobody can use your key; each visitor starts in demo mode.
- **Saved office files (`.json`) never include keys.**
- **API usage is billed by each provider.** One task calls an AI 2 to 4 times (assign, work, review, and an optional revision). Turn off *Send to review* to save calls.
- Do not paste passwords, keys or personal data into tasks.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| The page is blank on GitHub Pages | Make sure `index.html` is at the top level of the repository, not inside a subfolder. |
| "Could not connect" with a local server | Ollama needs browser access allowed, for example `OLLAMA_ORIGINS=* ollama serve`. Some providers block calls from browsers (CORS). |
| "The key is wrong or has no access" | Check that you copied the whole key and that the account has API billing set up. |
| "The model name or address was not found" | Update the model name from the provider's model list. |
| Too many requests | You hit a rate or spending limit. Wait a little, or check your provider dashboard. |
| PDF button | It opens the print dialog. Choose **Save as PDF** as the printer. |

## Project structure

```
index.html          page layout
assets/style.css    styles (light and dark)
assets/i18n.js      text in six languages, sample office, demo answers
assets/scene.js     2.5D office drawing, camera, animations
assets/engine.js    AI provider calls and demo mode
assets/app.js       state, editor, boss → staff → review pipeline
assets/icon.svg     icon
docs/               screenshots for this README
```

## Adding a language

Open `assets/i18n.js`, add an entry to `CO.LANGS`, a dictionary to `CO.I18N` (missing keys fall back to English), a sample office to `SAMPLE` and demo text to `DEMO`. Pull requests are welcome.

## Inspiration

Ideas borrowed and reshaped from other AI office projects: characters that animate with their work state and a layout you can edit ([pixel-agents](https://github.com/pablodelucca/pixel-agents)), and the boss/employee metaphor with a printer and day/night sky ([claude-office](https://github.com/paulrobello/claude-office)). Cloud Office runs entirely in the browser, adds a review department and mixed AI providers, and exports to Claude Code.

## License

[MIT](LICENSE)
