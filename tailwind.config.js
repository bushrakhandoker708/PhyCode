// Colours are named by job and defined as variables in src/styles/globals.css.
// Inside an element with the class "night" the same names give the dark set.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    // Corners of a printed page, not of a soft card.
    borderRadius: { none: "0", DEFAULT: "2px", md: "2px", lg: "3px", xl: "3px", "2xl": "4px", full: "9999px" },
    extend: {
      colors: {
        paper: token("paper"), // page
        surface: token("surface"), // raised sheet
        elevated: token("elevated"), // quiet fill
        line: token("line"),
        ink: token("ink"),
        muted: token("muted"),
        heading: token("heading"),
        link: token("link"),
        action: token("action"), // the main action
        actionHover: token("action-hover"),
        onAction: token("on-action"),
        accent: token("accent"), // measurements
        amber: token("amber"),
        success: token("success"),
        danger: token("danger"),
      },
      fontFamily: {
        sans: ["DM Sans", "Noto Sans Bengali", "Nirmala UI", "Kohinoor Bangla", "Bangla Sangam MN", "system-ui", "sans-serif"],
        heading: ["Italiana", "Georgia", "serif"],
        mono: ["IBM Plex Mono", "Consolas", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
