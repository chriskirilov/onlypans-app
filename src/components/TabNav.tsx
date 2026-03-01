"use client";

import { usePathname, useRouter } from "next/navigation";
import styles from "./TabNav.module.css";

export default function TabNav() {
  const pathname = usePathname();
  const router = useRouter();

  const tabs = [
    { label: "Pantry", href: "/" },
    { label: "Meal Plan", href: "/plan" },
  ];

  return (
    <nav className={styles.nav}>
      {tabs.map((tab) => (
        <button
          key={tab.href}
          className={`${styles.tab} ${pathname === tab.href ? styles.tabActive : ""}`}
          onClick={() => router.push(tab.href)}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}
