import React from "react";

interface InputErrorTooltipProps {
  message?: string;
}

export function InputErrorTooltip({ message }: InputErrorTooltipProps) {
  if (!message) return null;

  return (
    <div className="absolute left-0 top-full mt-1.5 z-20 animate-fade-in pointer-events-none">
      {/* Seta superior do tooltip */}
      <div className="absolute -top-1.5 left-4 w-3 h-3 bg-white rotate-45 border-t border-l border-gray-300" />

      {/* Caixa do Tooltip com o quadrado de aviso laranja */}
      <div className="flex items-center gap-2.5 bg-white text-gray-900 px-3 py-2 rounded-md shadow-lg border border-gray-200">
        <div className="flex items-center justify-center w-6 h-6 bg-amber-600 rounded text-white shrink-0 font-bold text-xs">
          !
        </div>
        <span className="text-xs font-medium whitespace-nowrap leading-none">
          {message}
        </span>
      </div>
    </div>
  );
}