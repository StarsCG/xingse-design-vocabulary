<div align="center">

# Xingse Design Vocabulary (形色设计词典) 1.0.2

**Turn vague feedback like "the modal feels too stiff" into previewable, tunable, AI-ready design specs.**

[简体中文](README.md) | English

[Live Preview (GitHub Pages)](https://starscg.github.io/xingse-design-vocabulary/) · [v1.0.2 Release](https://github.com/StarsCG/xingse-design-vocabulary/releases/tag/v1.0.2) · [One-Line Skill Install](#one-line-agent-skill-install)

</div>

<p align="center">
  <img src="docs/assets/demo.gif" alt="Xingse Design Vocabulary interactive demo: search, tune spring damping, copy AI spec, and switch themes" width="880">
</p>

You don't need to memorize UI terminology to describe what feels wrong. **Xingse Design Vocabulary** packs **92 interactive UI/UX & motion design terms** into a **single zero-dependency offline HTML file (~238 KB)** paired with a **local Agent Skill** (zero idle token overhead). Preview effects live, tweak sliders side-by-side, and export structured specs or CSS straight to your coding agent.

*(Note: The interactive UI and term descriptions are currently in Chinese, with full English term names and searchable English keywords built in.)*

## Highlights

- **Search by symptoms or terms**: Query by Chinese/English names, aliases, or plain descriptions (e.g., *"Spring Animation"*, *"Glassmorphism"*, *"3D Tilt"*, *"Drawer"*).
- **Live side-by-side comparison**: Compare *Glassmorphism* vs. *Liquid Glass*, or *Spring Animation* vs. *Easing* with playable/pausable timelines.
- **Tunable parameters & acceptance criteria**: Adjust live sliders (blur radius, damping ratio, natural frequency, drawer width, etc.) and generate copy-ready AI implementation prompts with dynamic verification checks.
- **Collections, CSS & Markdown export**: Bookmark effects, combine them per UI target, copy CSS directly (48 terms supported), or export a structured Markdown design spec.
- **Constraint-aware local Agent Skill**: Lets AI agents query terms on demand via local Node.js scripts without loading the full dictionary into context—respecting exclusions (*"no glassmorphism"*), no-overshoot limits, and *"leave as-is"* boundaries.

Covers **9 categories**: Visual Styles, Lighting & Texture, Motion & Transitions, Pointer Interactions, Scroll Effects, Typography, Layout, UX & Game Feel, and Foundations & Accessibility.

<p align="center">
  <img src="docs/assets/themes-preview.png" alt="Light and Dark theme comparison" width="880">
</p>

## Downloads

| Use Case | File | First Step |
| --- | --- | --- |
| Browse offline or share with teammates | [xingse-design-vocabulary-1.0.2.html](https://github.com/StarsCG/xingse-design-vocabulary/releases/download/v1.0.2/xingse-design-vocabulary-1.0.2.html) | Save locally and open in any browser |
| Let AI agents query specs & launch demos | [xingse-design-vocabulary-1.0.2.zip](https://github.com/StarsCG/xingse-design-vocabulary/releases/download/v1.0.2/xingse-design-vocabulary-1.0.2.zip) | Unzip and place `design-vocabulary/` in your agent's skills directory |

The Skill ZIP already bundles the exact same offline HTML file (`viewer/`). Checksums are listed in [SHA256SUMS.txt](https://github.com/StarsCG/xingse-design-vocabulary/releases/download/v1.0.2/SHA256SUMS.txt). No server, login, or paid API required.

## One-Line Agent Skill Install

Requires local Node.js (v22+ recommended) for the CLI scripts (`scripts/query.cjs` and `scripts/open.cjs`).

### Windows (PowerShell)

```powershell
# Standard ~/.agents/skills
$zip="$env:TEMP\xingse-1.0.2.zip"; Invoke-WebRequest "https://github.com/StarsCG/xingse-design-vocabulary/releases/download/v1.0.2/xingse-design-vocabulary-1.0.2.zip" -OutFile $zip; Expand-Archive $zip "$HOME\.agents\skills" -Force; Remove-Item $zip

# Claude Code (~/.claude/skills)
$zip="$env:TEMP\xingse-1.0.2.zip"; Invoke-WebRequest "https://github.com/StarsCG/xingse-design-vocabulary/releases/download/v1.0.2/xingse-design-vocabulary-1.0.2.zip" -OutFile $zip; Expand-Archive $zip "$HOME\.claude\skills" -Force; Remove-Item $zip

# Antigravity (~/.gemini/config/skills)
$zip="$env:TEMP\xingse-1.0.2.zip"; Invoke-WebRequest "https://github.com/StarsCG/xingse-design-vocabulary/releases/download/v1.0.2/xingse-design-vocabulary-1.0.2.zip" -OutFile $zip; Expand-Archive $zip "$HOME\.gemini\config\skills" -Force; Remove-Item $zip
```

### macOS / Linux (bash / zsh)

```bash
# Standard ~/.agents/skills (use ~/.claude/skills for Claude Code, ~/.gemini/config/skills for Antigravity)
mkdir -p ~/.agents/skills && curl -fsSL "https://github.com/StarsCG/xingse-design-vocabulary/releases/download/v1.0.2/xingse-design-vocabulary-1.0.2.zip" -o /tmp/xingse-1.0.2.zip && unzip -qo /tmp/xingse-1.0.2.zip -d ~/.agents/skills && rm /tmp/xingse-1.0.2.zip
```

### Quick CLI Check

```bash
cd ~/.agents/skills/design-vocabulary
node scripts/open.cjs --id 22
node scripts/query.cjs design "Spring Animation"
```

## Local Data & Privacy

All 92 demos and search work 100% offline. Bookmarks, collections, and slider values are stored locally in browser `localStorage` (`xingse.v1`). No telemetry or remote requests are made during browsing.

## Repository Structure

```text
.
├── docs/
│   ├── assets/                     # Demo GIF & light/dark theme previews
│   └── index.html                  # GitHub Pages live preview (byte-identical to offline HTML)
├── skills/
│   └── design-vocabulary/          # Standard Agent Skill (SKILL.md, scripts, references, viewer)
├── LICENSE                         # MIT License
├── README.md                       # Chinese README
└── README.en.md                    # English README
```

## Acknowledgements & License

- Inspired by [@RhymeTheDev](https://x.com/RhymeTheDev)'s *85 Design Terms for Vibe Coding* and its Chinese community compilation on Xiaoheihe ([post](https://www.xiaoheihe.cn/app/bbs/link/6c2472f2ca32)).
- Independently rebuilt and expanded to 92 terms with original interactive offline demos, procedural graphics, parameter controls, CSS/Markdown exporters, and a local query compiler.
- Released under the [MIT License](LICENSE).
