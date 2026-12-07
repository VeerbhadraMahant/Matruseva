"use client";

import { useState, type ComponentType, type ReactNode } from "react";

// Button that preloads a dynamically imported modal on hover/focus and mounts it on click.
// The caller owns the module-level next/dynamic() so the bundler can still split it.
export function LazyModalButton<P>({
  preload,
  Modal,
  modalProps,
  icon,
  label,
  title,
  className,
}: {
  preload: () => unknown;
  Modal: ComponentType<P & { onClose: () => void }>;
  modalProps: P;
  icon: ReactNode;
  label: ReactNode;
  title: string;
  className: string;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onMouseEnter={() => void preload()}
        onFocus={() => void preload()}
        onClick={() => setIsOpen(true)}
        className={className}
        title={title}
      >
        {icon}
        <span>{label}</span>
      </button>

      {isOpen && <Modal {...modalProps} onClose={() => setIsOpen(false)} />}
    </>
  );
}
