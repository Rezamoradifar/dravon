"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // Navigation stays visible if a WebView pauses animations or skips exit events.
  return (
    <motion.div key={pathname} initial={{ y: 5 }} animate={{ y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}>
      {children}
    </motion.div>
  );
}
