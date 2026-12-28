"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BrandLogo } from "@/components/ui/BrandLogo";

/**
 * Full-screen brand loader shown briefly on initial app hydration.
 * Fades out smoothly and never traps keyboard or screen-reader users.
 */
export function SiteLoader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(false), 650);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Loading Kanpur Medical Store"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white"
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center gap-4"
          >
            <BrandLogo size="lg" className="shadow-[0_12px_32px_rgba(27,59,92,0.22)] rounded-[15px]" />

            <div className="text-center">
              <p className="text-[19px] font-bold tracking-[-0.02em] text-[#111827]">
                Kanpur <span className="text-[#1B3B5C]">Medical Store</span>
              </p>
              <p className="mt-0.5 text-[12px] font-medium text-[#5B6472]">
                UP FSDA Verified Pharmacy
              </p>
            </div>

            <div className="mt-1 h-1 w-36 overflow-hidden rounded-full bg-[#EEF3F7]">
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: "0%" }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full rounded-full bg-[#1B3B5C]"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
