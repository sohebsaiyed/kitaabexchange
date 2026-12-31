/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F7F5EF",
        shell: "#FFFFFF",
        sand: "#EFEAE0",
        ink: {
          50: "#F4F2ED",
          100: "#E8E4DA",
          200: "#D8D2C5",
          300: "#BCB5A6",
          400: "#958E80",
          500: "#6F695E",
          600: "#4E4A43",
          700: "#37342E",
          800: "#262420",
          900: "#1C1B18",
          950: "#121110"
        },
        // One red accent, as in the reference: the rail's active pill, the
        // small "off" tags and the hover state. Everything else stays ink.
        coral: {
          50: "#FDF2F1",
          100: "#FBDEDC",
          200: "#F5BEBA",
          300: "#EE9791",
          400: "#E5706A",
          500: "#D2453D",
          600: "#B93932",
          700: "#952D28",
          800: "#71231F",
          900: "#4E1815"
        },
        sage: {
          50: "#F0F4EC",
          100: "#DEE8D6",
          200: "#C0D4B4",
          300: "#9AB88C",
          400: "#769669",
          500: "#587A4C",
          600: "#435E3A",
          700: "#35482E"
        }
      },
      fontFamily: {
        sans: ["DM Sans", "Inter", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
        display: ["Playfair Display", "Georgia", "Times New Roman", "serif"],
        serif: ["Playfair Display", "Georgia", "serif"]
      },
      borderRadius: {
        card: "18px",
        panel: "26px",
        cover: "4px"
      },
      boxShadow: {
        soft: "0 1px 2px rgba(28, 27, 24, 0.04)",
        card: "0 24px 48px -36px rgba(28, 27, 24, 0.45)",
        cover: "0 26px 38px -20px rgba(28, 27, 24, 0.55)",
        pop: "0 34px 70px -40px rgba(28, 27, 24, 0.55)"
      },
      letterSpacing: {
        label: "0.14em"
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" }
        },
        "slide-in": {
          "0%": { transform: "translateX(100%)" },
          "100%": { transform: "translateX(0)" }
        },
        shimmer: {
          "0%": { backgroundPosition: "-400px 0" },
          "100%": { backgroundPosition: "400px 0" }
        }
      },
      animation: {
        "fade-up": "fade-up 0.3s ease-out both",
        "slide-in": "slide-in 0.3s cubic-bezier(0.22, 1, 0.36, 1) both",
        shimmer: "shimmer 1.5s linear infinite"
      }
    }
  },
  plugins: []
};
