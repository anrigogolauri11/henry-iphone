import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#effaf3", 100: "#d8f3e1", 200: "#b3e6c7", 300: "#80d3a2", 400: "#4bbb7b",
          500: "#22a85a", 600: "#178a48", 700: "#146f3b", 800: "#13582f", 900: "#104a28",
        },
        ink: { DEFAULT: "#111113", soft: "#6e6e73", mute: "#a1a1a6" },
        canvas: "#f3f3f3",
      },
      fontFamily: {
        sans: ['"Noto Sans Georgian"', '"BPG Nino Mtavruli"', "Sylfaen", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "Roboto", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 1px 2px rgba(0,0,0,.04), 0 8px 30px rgba(0,0,0,.06)",
        lift: "0 2px 4px rgba(0,0,0,.05), 0 18px 50px rgba(0,0,0,.10)",
      },
      keyframes: {
        fadeUp: { "0%": { opacity: "0", transform: "translateY(14px)" }, "100%": { opacity: "1", transform: "none" } },
        pop: { "0%": { opacity: "0", transform: "scale(.96)" }, "100%": { opacity: "1", transform: "none" } },
        marquee: { "0%": { transform: "translateX(0)" }, "100%": { transform: "translateX(-50%)" } },
        floaty: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-10px)" } },
      },
      animation: {
        "fade-up": "fadeUp .6s cubic-bezier(.2,.7,.2,1) both",
        pop: "pop .25s ease-out both",
        floaty: "floaty 6s ease-in-out infinite",
        marquee: "marquee 40s linear infinite",
      },
    },
  },
  plugins: [],
};
export default config;
