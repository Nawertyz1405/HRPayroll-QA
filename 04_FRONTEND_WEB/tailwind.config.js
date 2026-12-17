// Design tokens (UI 2.0): neutral ink + pine green accent, ochre for secondary categories.
// The default Tailwind blue/indigo/violet/sky/purple scales are remapped on purpose so that every existing
// utility class follows the tokens (no decorative gradients, no default blue/purple "AI" look).
const pine = { 50: "#f0f7f3", 100: "#dcefe3", 200: "#b9dec8", 300: "#8cc5a6", 400: "#5aa57f", 500: "#3a8762", 600: "#2a6e4f", 700: "#225a41", 800: "#1d4835", 900: "#173b2c", 950: "#0d241a" };
const ochre = { 50: "#fbf6ea", 100: "#f5e8c7", 200: "#ecd391", 300: "#dfb65a", 400: "#cf9a35", 500: "#b07d22", 600: "#8f641a", 700: "#714f17", 800: "#5c4116", 900: "#4c3615", 950: "#2b1e0b" };
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: {
    navy: { 900: "#1c1f1d", 800: "#262a27", 700: "#323733" },
    brand: { DEFAULT: pine[600], ...pine },
    blue: pine, sky: pine, indigo: ochre, violet: ochre, purple: ochre,
  },
    fontFamily: { sans: ["Inter", "Segoe UI", "system-ui", "sans-serif"] } } },
  plugins: [],
};
