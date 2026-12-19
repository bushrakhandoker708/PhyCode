// Colours are named by job and defined as variables in src/styles/globals.css.
// Inside an element with the class "night" the same names give the dark set.
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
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
        sans: ["DM Sans", "system-ui", "sans-serif"],
        heading: ["Fraunces", "Georgia", "serif"],
        mono: ["Consolas", "ui-monospace", "Menlo", "monospace"],
      },
    },
  },
  plugins: [],
};
