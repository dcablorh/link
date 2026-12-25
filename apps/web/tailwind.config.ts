import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "../../packages/ui/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#FAF8F4",
        surface: "#FFFFFF",
        ink: "#24221F",
        accent: "#A45C27",
        muted: "#716A62",
        line: "#E8E0D6",
        ok: "#2F6B4F",
        warn: "#8A5A14",
        danger: "#9B2C2C",
      },
      borderRadius: { card: "12px", ctl: "8px" },
      fontFamily: { sans: ["Inter", "Segoe UI", "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};

export default config;
