export const siteConfig = {
  name: "Table Tennis Analytics",
  description:
    "A modern foundation for managing players, match records, and performance analytics.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:4000",
  primaryColor: "#0B82FF",
  navItems: [
    { label: "Home", href: "/" },
    { label: "Dashboard", href: "/dashboard" },
  ],
};
