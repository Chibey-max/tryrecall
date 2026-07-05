import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        base: "#0b0c0d",       // near-black
        panel: "#131415",
        line: "#232527",
        ink: "#e9e6df",        // off-white
        dim: "#8b8f8e",
        accent: "#7fe3b4",     // single accent, reserved for "remembered/verified" states
      },
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        mono: ["JetBrains Mono", "IBM Plex Mono", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
