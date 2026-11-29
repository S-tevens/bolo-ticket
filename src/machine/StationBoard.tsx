// The yellow-and-black station name board, drawn in CSS so it stays sharp at any size.
// All sizes are container units (cqw): the board scales with whatever width it is given.

interface Props {
  /** Short legs, for when the board hangs above the machine on narrow screens. */
  compact?: boolean;
}

export function StationBoard({ compact = false }: Props) {
  const legs = compact ? 10 : 62; // post length below the panel, in cqw
  const panelTop = 5;
  const panelHeight = 44;
  const baseHeight = compact ? 0 : 10;
  const height = panelTop + panelHeight + legs + baseHeight;

  return (
    <div className="w-full select-none" style={{ containerType: "inline-size" }}>
      <div
        role="img"
        aria-label="Station name board: Scaler × Wispr. Height above mean sea level 491.50 metres."
        className="relative"
        style={{ height: `${height}cqw` }}
      >
        {[3, 85].map((left) => (
          <div key={left} className="absolute" style={{ left: `${left}cqw`, top: 0, width: "12cqw", bottom: 0 }}>
            {/* Cap */}
            <div className="board-post-cap mx-auto" style={{ width: "10cqw", height: "3.2cqw" }} />
            {/* Post */}
            <div
              className="board-post mx-auto"
              style={{ width: "7.4cqw", height: `calc(100% - 3.2cqw - ${baseHeight * 0.55}cqw)` }}
            />
            {/* Concrete base */}
            {!compact && (
              <div className="board-base absolute left-0 right-0" style={{ bottom: 0, height: `${baseHeight}cqw`, borderRadius: "0.8cqw" }} />
            )}
          </div>
        ))}

        {/* Panel */}
        <div
          className="board-panel absolute flex flex-col items-center justify-center text-center text-[#111]"
          style={{
            left: "8cqw",
            right: "8cqw",
            top: `${panelTop}cqw`,
            height: `${panelHeight}cqw`,
            borderWidth: "1.5cqw",
            borderRadius: "0.6cqw",
            gap: "0.6cqw",
          }}
        >
          <div lang="hi" className="font-black leading-none" style={{ fontFamily: "'Noto Sans Devanagari', sans-serif", fontSize: "9.4cqw" }}>
            स्केलर × विस्पर
          </div>
          <div className="font-black leading-none" style={{ fontSize: "7.6cqw", letterSpacing: "-0.01em" }}>
            SCALER × WISPR
          </div>
          <div lang="hi" className="font-bold leading-none" style={{ fontFamily: "'Noto Sans Devanagari', sans-serif", fontSize: "3.3cqw", marginTop: "1.2cqw" }}>
            समुद्र तल से ऊँचाई 491.50 मीटर
          </div>
          <div className="font-bold leading-none tracking-wide" style={{ fontSize: "2.9cqw" }}>
            HEIGHT ABOVE M.S.L. 491.50 METRE
          </div>
        </div>
      </div>
    </div>
  );
}
