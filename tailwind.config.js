/** @type {import('tailwindcss').Config} */
const channel = (name) => `rgb(var(--${name}) / <alpha-value>)`;

module.exports = {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        felt: channel("felt"),
        "felt-deep": channel("felt-deep"),
        ink: channel("ink"),
        wood: channel("wood"),
        card: channel("card"),
        gold: channel("gold"),
        "gold-deep": channel("gold-deep"),
        parchment: channel("parchment"),
        sepia: channel("sepia"),
        mint: channel("mint"),
        ruby: channel("ruby"),
        sky: channel("sky"),
        plum: channel("plum"),
        bone: channel("bone"),
        muted: channel("muted")
      },
      fontFamily: {
        display: ["Eczar", "Georgia", "serif"],
        ui: ["Figtree", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};
