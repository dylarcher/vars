# Static CSS token vars & CSS module styles

Tokens &amp; component styles in vanilla CSS custom properties w/`@layer`-ordered imports &mdash;
no preprocessor, no build step required.

<table><tr><td><details><summary><b>View Project Hierarchy</b></summary>

The directory structure of `libs/vars/` is organized into several key folders and files, each serving a specific purpose in the management of CSS tokens and component styles. Below is an outline of the project hierarchy, illustrating the relationships between global token definitions, component stylesheets, test suites, and development tools.

```sh
🗀 libs/vars/
├── 🗀 defs/                        Design token definitions
│   ├── global.css                 Entry-point — reset + @layer token imports
│   ├── 🗀 primitives/              Raw design values (5 files)
│   │   ├── colors.css             Brand, palette, neutral, special, alpha, lighten/darken
│   │   ├── effects.css            Shadow, opacity
│   │   ├── fonts.css              Typeface, size, track, gaps, weight
│   │   ├── layout.css             Radius, spacing, z-depth
│   │   └── motion.css             Duration, easing
│   └── 🗀 semantic/                Purpose-mapped aliases (9 files)
│       ├── bg.css                 Background colors (action, control, feedback, nav…)
│       ├── borders.css            Border colors (action, control, feedback, nav, surface)
│       ├── display.css            Typography (typeface, size, track, gaps, weight)
│       ├── icons.css              Icon colors (action, control, feedback, surface)
│       ├── layout.css             Radius, spacing, elevation, depth
│       ├── states.css             Focus ring, transition, opacity, disabled
│       ├── text.css               Text colors (action, control, feedback, nav, surface)
│       ├── noref.css              Reset / fallback tokens
│       └── utils.css              Placeholder & section utility colors
│
├── 🗀 refs/                        Component stylesheets
│   └── 🗀 components/              CSS modules grouped by category
│       ├── 🗀 brand/               Icon, illustration
│       ├── 🗀 findbestpricetool/   Actionbar, applemap, backbutton, googlemap…
│       ├── 🗀 forms/               Checkbox, fileupload, textbox, dropdown…
│       │   ├── 🗀 dropdown/        Control, group, menu, menulist, option…
│       │   ├── 🗀 shared/          Charactercount, error, inputcontainer, label…
│       │   ├── 🗀 textarea/        Styledautosizer, stylednativeinput
│       │   └── 🗀 textbox/         Stylednativeinput
│       ├── 🗀 general/             Alert, badge, button, drawer, modal, spinner…
│       │   ├── 🗀 menu/            Group, item
│       │   └── 🗀 table/           Columntypes
│       ├── 🗀 layout/              Grid, shelf, stack
│       └── 🗀 typography/          Body, heading, title, bold, italic…
│
├── 🗀 tests/                       Test suites
│   ├── launch.test.js             CLI / server tests
│   └── node.test.js               Ref helper tests
│
├── 🗀 tools/                       Dev CLI &amp; utilities
│   ├── launch.js                  CLI entry-point (see table above)
│   └── node.js                    Ref custom-element helper
│
├── vitest.config.js               Test runner config
├── index.html                     Demo page — loads global.css + component imports
└── README.md
```

</details></td></tr></table>

## Table of Contents

- [CLI Tools](#cli-tools)
- [Tokens](#tokens)
- [Diagrams](#diagrams)

### CLI Tools

**START DEV SERVER** (_on `:3100`_)

```sh
# CLI usage…                        # use "chmod +x tools/launch.js" to elevate access
node tools/launch.js [command/s]    # toolkit syntax structure (uses browser-sync)

# CLI options…                      # flags/params
-h,--help                           # show CLI usage help
-p,--port <number>                  # dev server port (default: 3100)
--no-open                           # suppress automatic browser launch
--ui                                # enable the browser-sync admin UI

# CLI start commands…
node tools/launch.js                # entry-point (also, alias for `start`)
bun run start                       # serve with browser-sync live-reload

# CLI help cmd…
node tools/launch.js --help         # for global CLI usage help
bun run start -h                    # for start CLI usage help

# CLI stats cmd…
node tools/launch.js stats          # print token & component counts
bun run stats                       # print token & component counts

# CLI list cmd…
node tools/launch.js list           # list all component modules
bun run print                       # list all component modules

#? CLI real world examples…
bun run start --port 4200 --no-open # custom port, no browser open
node tools/launch.js start --ui     # enable browser-sync admin UI
bun start -p 5000 --no-open --ui    # combine all flags
node tools/launch.js stats          # print token & component counts
node tools/launch.js list           # list every module across categories
node tools/launch.js list forms     # list only form component modules
```

### Tokens

TYPE | STYLESHEET (`*.css` file) | CONSUMES (base)
:-- | :-- | :--
Base | `defs/primitives/colors.css` | Full color palette (6 hues x 8 stops + neutrals + alpha/lighten/darken variants)
Base | `defs/primitives/effects.css` | Box shadows (`--shadow-xs`..`xl`) &amp; opacity scale
Base | `defs/primitives/fonts.css` | Font families, size ramp (10–28 px), tracking, line gaps, weights
Base | `defs/primitives/layout.css` | Border radii, 15-step spacing scale, z-index tiers
Base | `defs/primitives/motion.css` | Timing functions &amp; duration scale (0–600 ms)
Bridge | `defs/semantic/bg.css` | `colors.css`
Bridge | `defs/semantic/borders.css` | `colors.css`
Bridge | `defs/semantic/display.css` | `fonts.css`
Bridge | `defs/semantic/icons.css` | `colors.css`
Bridge | `defs/semantic/layout.css` | `layout.css` `effects.css`
Bridge | `defs/semantic/states.css` | `colors.css` `effects.css`
Bridge | `defs/semantic/text.css` | `colors.css`
Bridge | `defs/semantic/noref.css` | `colors.css`
Bridge | `defs/semantic/utils.css` | `colors.css`
Scoped | `refs/components/**/*.module.css` | Semantic imports vary per-component (bg, borders, display, icons, layout, noref, states, text)

### Diagrams

A series of diagrams illustrate the import relationships between CSS files in `libs/vars/`.
The first figure shows the overall structure of CSS imports, while subsequent diagrams zoom-in
on specific relationships between token files and component CSS module styles.

<table width="100%">
<tr>
  <th>DESCRIPTION / RATIONALE / DETAILS</th>
  <th>DIAGRAMS / FIGURES / CHARTS / GRAPHS</th>
<tr>
  <td width="360">
  <p><b>Global CSS Token Deps&hellip;</b></p>
  <p>Single entry-point loaded by <code>index.html</code>. It declares <code>reset</code>, <code>tokens</code>, &amp; <code>demo</code> layers, then imports each semantic file into ordered sub-layers w/in <code>tokens</code></p>
  <p>The base token theme presets layer. Each file defines a specific token category and is designed to be consumed by semantic token files <i>only</i>. The primitive layer is the theme option presets layer that standardizes the raw design values for colors, fonts, layout, and effects. These files are not intended to be imported directly by component stylesheets; instead, they serve as the foundational building blocks for the semantic token layer</p></td>
  <td width="auto" valign="top"><b><code>global.css</code> (<i>static</i>)</b>

```mermaid
graph LR
  subgraph "index.html"
    HTML["&lt;link href='defs/global.css'&gt;"]
  end

  HTML --> GC["defs/global.css"]

  subgraph "@layer reset"
    GC --> RESET[":root reset + box-sizing + body"]
  end

  subgraph "@layer tokens"
    GC --> |"borders"| BORDERS["semantic/borders.css"]
    GC --> |"display"| DISPLAY["semantic/display.css"]
    GC --> |"layout"| LAYOUT["semantic/layout.css"]
    GC --> |"states"| STATES["semantic/states.css"]
    GC --> |"noref"| noref["semantic/noref.css"]
    GC --> |"icons"| ICONS["semantic/icons.css"]
    GC --> |"utils"| UTILS["semantic/utils.css"]
    GC --> |"text"| TEXT["semantic/text.css"]
    GC --> |"bg"| BG["semantic/bg.css"]
  end

  subgraph "@layer demo"
    GC --> DEMO["grid areas for index.html sections"]
  end
```

</td>
</tr>
<tr>
  <td width="360">
  <p><b>Primitive-to-Semantic Import Deps&hellip;</b></p>
  <p>Each semantic file imports the primitive files it needs to relay styles to the component CSS modules&hellip; The semantic tier acts as a unified language between development and design teams, ensuring consistency and maintainability across the design system.</p>
  <p><i>Semantic stylesheets import <b>ONLY</b> primitive tokens directly</i>. The semantic layer serves as the intermediary between the raw design values defined in the primitive layer and the component stylesheets. </p></td>
  <td width="auto" valign="top"><b>Primitive → Semantic (<i>tokens</i>)</b>

```mermaid
graph RL
  subgraph "defs/primitives/"
    P_COLORS["colors.css"]
    P_FONTS["fonts.css"]
    P_LAYOUT["layout.css"]
    P_EFFECTS["effects.css"]
  end

  subgraph "defs/semantic/"
    S_BG["bg.css"]
    S_BORDERS["borders.css"]
    S_DISPLAY["display.css"]
    S_ICONS["icons.css"]
    S_LAYOUT["layout.css"]
    S_STATES["states.css"]
    S_TEXT["text.css"]
    S_noref["noref.css"]
    S_UTILS["utils.css"]
  end

  S_BG --> P_COLORS
  S_BORDERS --> P_COLORS
  S_DISPLAY --> P_FONTS
  S_ICONS --> P_COLORS
  S_LAYOUT --> P_LAYOUT
  S_LAYOUT --> P_EFFECTS
  S_STATES --> P_COLORS
  S_STATES --> P_EFFECTS
  S_TEXT --> P_COLORS
  S_noref --> P_COLORS
  S_UTILS --> P_COLORS
```

</td>
</tr><tr>
  <td width="360"><p><b>Semantic-to-Component Inheritance&hellip;</b></p><p>Each component module imports the semantic token files it needs. No component CSS Module imports primitive tokens directly; <b>ONLY</b> semantic tokens are allowed. The <code>layout</code> category (grid, shelf, stack) relies solely on tokens inherited from the <code>global.css</code> cascade. <code>utils.css</code> provides tokens through the global cascade without requiring component-level imports</p><p>Organized into CSS Modules grouped by category and imported into <code>index.html</code> via embedded <code>style</code> blocks. The component stylesheets define the specific styles for UI components, such as buttons, forms, layout elements, and typography. They rely on the semantic tokens to ensure consistency with the design system while allowing for flexibility in styling individual components</p></td>
  <td width="auto" valign="top"><b>Semantic (<i>tokens</i>) → Component (<i>styles</i>)</b>

```mermaid
graph RL
  subgraph "defs/semantic/"
    S_BG["bg.css"]
    S_BORDERS["borders.css"]
    S_DISPLAY["display.css"]
    S_ICONS["icons.css"]
    S_LAYOUT["layout.css"]
    S_NOREF["noref.css"]
    S_STATES["states.css"]
    S_TEXT["text.css"]
  end

  subgraph "refs/components/"
    BRAND["brand"]
    FBP["findbestpricetool"]
    FORMS["forms"]
    GEN["general"]
    TYPO["typography"]
  end

  BRAND --> S_ICONS

  FBP --> S_BG
  FBP --> S_BORDERS
  FBP --> S_DISPLAY
  FBP --> S_ICONS
  FBP --> S_LAYOUT
  FBP --> S_NOREF
  FBP --> S_TEXT

  FORMS --> S_BG
  FORMS --> S_BORDERS
  FORMS --> S_DISPLAY
  FORMS --> S_ICONS
  FORMS --> S_LAYOUT
  FORMS --> S_STATES
  FORMS --> S_TEXT

  GEN --> S_BG
  GEN --> S_BORDERS
  GEN --> S_DISPLAY
  GEN --> S_ICONS
  GEN --> S_LAYOUT
  GEN --> S_NOREF
  GEN --> S_STATES
  GEN --> S_TEXT

  TYPO --> S_DISPLAY
  TYPO --> S_TEXT
```

</td></tr>
<tr>
  <td width="360">
  <p><b>Component-to-Token Relationships&hellip;</b></p><p>Loads component <code>*.module.css</code> files via embedded <code>style</code> element blocks grouped by category. Parent modules re-import sub-modules where needed.</p><p>The bridge token reference mapping layer. Each file defines semantic tokens that consume primitive tokens, providing a meaningful abstraction for component styles. It organizes tokens into categories such as background colors, border colors, typography, layout, states, and utilities, making it easier for component styles to reference design values in a purposeful way.</p></td>
  <td width="auto" valign="top"><b>CSS Module Relational Data (<i>flow</i>)</b>

```mermaid
graph LR
  IDX["index.html — 84 modules total"]

  IDX --> BRAND["Brand (2)"]
  IDX --> FBP["FindBestPriceTool (8)"]
  IDX --> FORMS["Forms (15 + 18 nested)"]
  IDX --> GEN["General (21 + 3 nested)"]
  IDX --> LAY["Layout (3)"]
  IDX --> TYPO["Typography (14)"]

  FORMS --> |"sub-modules"| DD["dropdown/* (9)"]
  FORMS --> |"sub-modules"| SH["shared/* (6)"]
  FORMS --> |"sub-modules"| TA["textarea/* (2)"]
  FORMS --> |"sub-modules"| TB["textbox/* (1)"]

  GEN --> |"sub-modules"| MN["menu/* (2)"]
  GEN --> |"sub-modules"| TBL["table/* (1)"]
```

</td></tr></table>
