"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";

export interface TooltipProps {
  content: React.ReactNode;
  children?: React.ReactNode;
  maxWidthClass?: string;
  className?: string;
  position?: "top" | "bottom" | "left" | "right";
  align?: "left" | "right" | "center";
  alwaysShowOnHover?: boolean;
}

export function Tooltip({
  content,
  children,
  maxWidthClass = "max-w-xs",
  className = "",
  position = "top",
  align = "center",
}: TooltipProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const triggerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = () => {
    if (triggerRef.current) {
      const rect = triggerRef.current.getBoundingClientRect();

      let horizontalLeft = rect.left + rect.width / 2;
      if (align === "left") {
        horizontalLeft = rect.left;
      } else if (align === "right") {
        horizontalLeft = rect.right;
      }

      if (position === "right") {
        setCoords({
          top: rect.top + rect.height / 2,
          left: rect.right + 10,
        });
      } else if (position === "left") {
        setCoords({
          top: rect.top + rect.height / 2,
          left: rect.left - 10,
        });
      } else if (position === "bottom") {
        setCoords({
          top: rect.bottom + 8,
          left: horizontalLeft,
        });
      } else {
        setCoords({
          top: rect.top - 8,
          left: horizontalLeft,
        });
      }
    }
  };

  const handleMouseEnter = () => {
    updatePosition();
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    setIsOpen(false);
  };

  if (content === null || content === undefined || content === "") {
    return <span className="text-app-text-secondary">-</span>;
  }

  const getTransform = () => {
    const xTransform =
      align === "left"
        ? "0%"
        : align === "right"
          ? "-100%"
          : "-50%";

    switch (position) {
      case "right":
        return "translateY(-50%)";
      case "left":
        return "translate(-100%, -50%)";
      case "bottom":
        return `translate(${xTransform}, 0)`;
      case "top":
      default:
        return `translate(${xTransform}, -100%)`;
    }
  };

  return (
    <div
      ref={triggerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`relative inline-flex max-w-full ${className}`}
    >
      {/* Elemento disparador */}
      <div className={children ? "max-w-full" : `truncate ${maxWidthClass}`}>
        {children || content}
      </div>

      {/* Portal direto no document.body para nunca ser cortado por overflow/transform */}
      {isOpen &&
        mounted &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              transform: getTransform(),
            }}
            className="z-9999 pointer-events-none flex flex-col items-center"
          >
            <div
              className={`bg-app-card border border-app-border text-app-text-primary text-xs rounded-xl px-3 py-2 shadow-2xl backdrop-blur-md font-medium text-left ${maxWidthClass} wrap-break-word whitespace-normal`}
            >
              {content}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}