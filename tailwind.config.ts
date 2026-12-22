import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          red: "#E52429",
          "red-dark": "#C21B1F",
          "red-soft": "#FEEBEC",
          blue: "#2563EB",
          "blue-soft": "#EFF6FF",
          navy: "#0F172A",
          slate: "#475569",
          surface: "#F4F6FA",
        },
      },
      fontFamily: {
        sans: ["Inter", "Segoe UI", "Roboto", "Helvetica Neue", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(15, 23, 42, 0.05), 0 6px 20px rgba(15, 23, 42, 0.04)",
        "card-hover": "0 4px 12px rgba(15, 23, 42, 0.08), 0 10px 28px rgba(15, 23, 42, 0.06)",
      },
    },
  },
  plugins: [],
};

export default config;
