/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F5F2EA",
        shell: "#FBFAF6",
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
        coral: {
          50: "#FDF1EF",
          100: "#FBDDDA",
          200: "#F6BFBB",
          300: "#EF9B97",
          400: "#E87C79",
          500: "#E0686A",
          600: "#C6504F",
          700: "#A33D3D",
          800: "#7C2E2E",
          900: "#5A2222"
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
        card: "20px",
        panel: "26px",
        cover: "7px"
      },
      boxShadow: {
        soft: "0 1px 2px rgba(28, 27, 24, 0.04)",
        card: "0 22px 44px -34px rgba(28, 27, 24, 0.45)",
        cover: "0 18px 28px -16px rgba(28, 27, 24, 0.5)",
        pop: "0 30px 70px -40px rgba(28, 27, 24, 0.55)"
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
