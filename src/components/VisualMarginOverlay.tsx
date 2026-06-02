import React from 'react';

interface VisualMarginOverlayProps {
  margins?: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  paperSize?: string;
  orientation?: 'portrait' | 'landscape';
  showLabels?: boolean;
}

export const VisualMarginOverlay: React.FC<VisualMarginOverlayProps> = ({
  margins = { top: 20, right: 20, bottom: 20, left: 20 },
  paperSize = 'A4',
  orientation = 'portrait',
  showLabels = true
}) => {
  const paperDimensions: Record<string, { width: number; height: number }> = {
    'A4': { width: 210, height: 297 },
    'F4': { width: 215, height: 330 },
    'Letter': { width: 215.9, height: 279.4 },
    '230x110': { width: 230, height: 110 }
  };

  const currentPaper = paperDimensions[paperSize] || paperDimensions.A4;
  const isLandscape = orientation === 'landscape';
  
  const widthMm = isLandscape ? currentPaper.height : currentPaper.width;
  const heightMm = isLandscape ? currentPaper.width : currentPaper.height;

  const t = margins?.top ?? 20;
  const r = margins?.right ?? 20;
  const b = margins?.bottom ?? 20;
  const l = margins?.left ?? 20;

  return (
    <div 
      className="absolute inset-0 pointer-events-none select-none z-50 overflow-visible print:hidden"
      style={{
        width: `${widthMm}mm`,
        height: `${heightMm}mm`,
      }}
    >
      {/* Top shaded rectangle */}
      {t > 0 && (
        <div 
          className="absolute bg-blue-500/10 border-b border-dashed border-blue-400"
          style={{
            top: 0,
            left: 0,
            right: 0,
            height: `${t}mm`
          }}
        />
      )}
      
      {/* Bottom shaded rectangle */}
      {b > 0 && (
        <div 
          className="absolute bg-blue-500/10 border-t border-dashed border-blue-400"
          style={{
            bottom: 0,
            left: 0,
            right: 0,
            height: `${b}mm`
          }}
        />
      )}

      {/* Left shaded rectangle */}
      {l > 0 && (
        <div 
          className="absolute bg-blue-500/10 border-r border-dashed border-blue-400"
          style={{
            top: `${t}mm`,
            bottom: `${b}mm`,
            left: 0,
            width: `${l}mm`
          }}
        />
      )}

      {/* Right shaded rectangle */}
      {r > 0 && (
        <div 
          className="absolute bg-blue-500/10 border-l border-dashed border-blue-400"
          style={{
            top: `${t}mm`,
            bottom: `${b}mm`,
            right: 0,
            width: `${r}mm`
          }}
        />
      )}

      {/* Printable Area border container */}
      <div 
        className="absolute border border-dashed border-blue-500"
        style={{
          top: `${t}mm`,
          right: `${r}mm`,
          bottom: `${b}mm`,
          left: `${l}mm`
        }}
      >
        {/* Margin Labels / Indicator Badges */}
        {showLabels && (
          <>
            {/* Top label */}
            {t > 0 && (
              <div 
                className="absolute top-1 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[9px] font-bold rounded px-1 py-0.5 whitespace-nowrap shadow-md z-50 pointer-events-none"
              >
                Top: {t}mm
              </div>
            )}
            {/* Bottom label */}
            {b > 0 && (
              <div 
                className="absolute bottom-1 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-[9px] font-bold rounded px-1 py-0.5 whitespace-nowrap shadow-md z-50 pointer-events-none"
              >
                Bottom: {b}mm
              </div>
            )}
            {/* Left label */}
            {l > 0 && (
              <div 
                className="absolute left-1 top-1/2 -translate-y-1/2 bg-blue-600 text-white text-[9px] font-bold rounded px-1 py-0.5 whitespace-nowrap shadow-md z-50 pointer-events-none"
              >
                Left: {l}mm
              </div>
            )}
            {/* Right label */}
            {r > 0 && (
              <div 
                className="absolute right-1 top-1/2 -translate-y-1/2 bg-blue-600 text-white text-[9px] font-bold rounded px-1 py-0.5 whitespace-nowrap shadow-md z-50 pointer-events-none"
              >
                Right: {r}mm
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
