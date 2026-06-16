/** ERPFlow design tokens — Sprint 2 */
export const colors = {
  primary: "#2563EB",
  primaryHover: "#1D4ED8",
  primaryLight: "#DBEAFE",
  secondary: "#0F172A",
  accent: "#7C3AED",
  success: "#059669",
  warning: "#D97706",
  error: "#DC2626",
  background: "#F8FAFC",
  surface: "#FFFFFF",
  border: "#E2E8F0",
  text: "#0F172A",
  textMuted: "#64748B",
} as const;

export const darkColors = {
  primary: "#3B82F6",
  primaryHover: "#2563EB",
  primaryLight: "#1E3A5F",
  secondary: "#F8FAFC",
  accent: "#A78BFA",
  success: "#10B981",
  warning: "#F59E0B",
  error: "#EF4444",
  background: "#0F172A",
  surface: "#1E293B",
  border: "#334155",
  text: "#F8FAFC",
  textMuted: "#94A3B8",
} as const;

export const spacing = {
  xs: "0.25rem",
  sm: "0.5rem",
  md: "1rem",
  lg: "1.5rem",
  xl: "2rem",
  "2xl": "3rem",
} as const;

export const radius = {
  sm: "0.375rem",
  md: "0.5rem",
  lg: "0.75rem",
  xl: "1rem",
  full: "9999px",
} as const;

export const typography = {
  fontFamily: "Inter, system-ui, sans-serif",
  fontSize: {
    xs: "0.75rem",
    sm: "0.875rem",
    base: "1rem",
    lg: "1.125rem",
    xl: "1.25rem",
    "2xl": "1.5rem",
    "3xl": "1.875rem",
  },
} as const;

export const sidebar = {
  width: "16rem",
  collapsedWidth: "4rem",
  background: "#0F172A",
  text: "#F8FAFC",
} as const;

export const theme = {
  colors,
  darkColors,
  spacing,
  radius,
  typography,
  sidebar,
};
