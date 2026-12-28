"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
}

interface SelectDropdownProps<T extends string = string> {
  id?: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  variant?: "default" | "accent";
}

/**
 * Accessible custom dropdown replacing browser-native `<select>` menus
 * with rounded popover styling, smooth chevron rotation, and checkmarks.
 */
export function SelectDropdown<T extends string = string>({
  id,
  value,
  options,
  onChange,
  disabled = false,
  placeholder = "Select an option",
  className = "",
  variant = "default",
}: SelectDropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const triggerTone =
    variant === "accent"
      ? "border-[#1B3B5C]/30 bg-[#EEF3F7]/70 font-semibold text-[#111827]"
      : "border-[#E5E7EB] bg-[#F6F7F8] font-medium text-[#111827]";

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-[14px] transition-colors focus:border-[#1B3B5C] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${triggerTone} ${
          open ? "border-[#1B3B5C] bg-white ring-2 ring-[#1B3B5C]/15" : ""
        }`}
      >
        <span className="truncate">
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#5B6472] transition-transform duration-150 ${
            open ? "rotate-180 text-[#1B3B5C]" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {open && !disabled && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: 4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.14 }}
            className="custom-scrollbar absolute right-0 left-0 z-50 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-[#E5E7EB] bg-white p-1.5 shadow-[0_12px_32px_rgba(17,24,39,0.12)]"
          >
            {options.map((opt) => {
              const isSelected = opt.value === value;
              return (
                <li key={opt.value} role="option" aria-selected={isSelected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? "bg-[#EEF3F7] text-[#1B3B5C]"
                        : "text-[#111827] hover:bg-[#F6F7F8]"
                    }`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-semibold">
                        {opt.label}
                      </span>
                      {opt.description && (
                        <span className="block text-[11px] text-[#5B6472]">
                          {opt.description}
                        </span>
                      )}
                    </span>
                    {isSelected && (
                      <Check className="h-4 w-4 shrink-0 text-[#1B3B5C]" />
                    )}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
