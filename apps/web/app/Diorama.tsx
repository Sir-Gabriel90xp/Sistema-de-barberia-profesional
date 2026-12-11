// Each illustration shares the same light source, depth and 300-unit stage.
function Subject({ world }: { world: string }) {
  const neon = "url(#enamel)",
    ink = "#161526",
    metal = "url(#chrome)";
  switch (world) {
    case "food":
      return (
        <g transform="rotate(-12 150 150)">
          <g className="lift">
            <path d="M49 110C49 12 251 12 251 110Z" fill="url(#bread)" />
            <path
              d="M85 80l8 -5m26 -8 6 3m27 -15 7 3m21 20 9 -4m15 15 7 -4"
              stroke="#fff3c1"
              strokeWidth="6"
            />
          </g>
          <path
            d="M49 201H251Q253 249 210 249H91Q47 249 49 201Z"
            fill="url(#bread)"
          />
          <rect x="40" y="169" width="220" height="39" rx="20" fill="#8d3925" />
          <path d="M40 154H260L212 192L182 170L130 190Z" fill="#ffdd38" />
          <g className="slice">
            <rect
              x="51"
              y="131"
              width="199"
              height="26"
              rx="13"
              fill="#ff4533"
            />
            <path
              fill="#acfb43"
              d="M41 114H259Q270 142 241 132T207 136T171 132T137 136T100 132T66 136T41 114Z"
            />
          </g>
        </g>
      );
    case "market":
      return (
        <g transform="rotate(8 150 150)">
          <path d="M61 105H239V248H61Z" fill={neon} />
          <path d="M86 248V154H146V248M166 154H218V207H166Z" fill={ink} />
          <path d="M101 186l22 -20m59 21 19 -17" stroke="#bdf9ff" />
          <g className="lift">
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                fill={i % 2 ? neon : "#fff9da"}
                d={`M${70 + i * 32} 62h32L${84 + i * 44} 118q-22 35 -44 0Z`}
              />
            ))}
          </g>
          <path d="M46 250H254" stroke={metal} strokeWidth="14" />
        </g>
      );
    case "beauty":
    case "barber":
      return (
        <g transform="rotate(30 150 150)">
          {[1, -1].map((n) => (
            <g
              key={n}
              transform={n === 1 ? "" : "translate(300 0) scale(-1 1)"}
            >
              <g className="snip">
                <path d="M87 207L207 33Q223 84 163 157L109 220Z" fill={metal} />
                <circle cx="93" cy="220" r="34" fill={neon} />
                <circle cx="93" cy="220" r="16" fill={ink} />
              </g>
            </g>
          ))}
          <circle cx="150" cy="148" r="10" fill={neon} />
        </g>
      );
    case "motor":
      return (
        <g transform="rotate(-9 150 150)">
          <path
            d="M15 144h52M8 171h30M36 205h37"
            stroke={neon}
            strokeWidth="9"
          />
          <g className="rev">
            <path
              fill={neon}
              d="M50 188V147L85 134L117 88Q125 78 144 78H190L231 131L267 142Q280 148 277 190Z"
            />
            <path fill={ink} d="M113 132L141 93H183L211 132Z" />
            <path d="M164 94V132" />
            <path d="M251 155H270" stroke="white" strokeWidth="10" />
          </g>
          {[99, 224].map((x) => (
            <g key={x}>
              <circle cx={x} cy="188" r="34" fill={ink} />
              <circle cx={x} cy="188" r="20" fill={metal} />
              <path className="wheel" d={`M${x - 15} 188h30m-15 -15v30`} />
            </g>
          ))}
        </g>
      );
    case "home":
      return (
        <g transform="rotate(-8 150 150)">
          <path fill={metal} d="M66 128L150 51L234 128V244H66Z" />
          <g className="lift">
            <path
              fill={neon}
              d="M32 132L150 28L268 132L245 155L150 75L55 155Z"
            />
          </g>
          <path fill={ink} d="M114 244V154H186V244Z" />
          <path
            className="pulseStar"
            fill={neon}
            d="M161 160L125 202H148L141 229L176 186H154Z"
          />
        </g>
      );
    case "shopping":
      return (
        <g transform="rotate(13 150 150)">
          <path
            fill="none"
            stroke={metal}
            strokeWidth="17"
            d="M105 126V88a45 45 0 0 1 90 0V126"
          />
          <path fill={neon} d="M66 100H234L254 250H46Z" />
          <path fill="#181327" opacity=".4" d="M234 100L215 229L254 250Z" />
          <path d="M103 121v6m91 -6v6" strokeWidth="16" />
          <g className="pulseStar">
            <path
              fill="#fff8cc"
              d="M145 135Q151 178 191 181Q151 187 145 226Q140 185 99 181Q140 176 145 135Z"
            />
          </g>
        </g>
      );
    case "fun":
      return (
        <g transform="rotate(-14 150 150)">
          <circle cx="148" cy="150" r="113" fill={ink} />
          <g className="wheel">
            {[73, 89, 100].map((r) => (
              <circle
                key={r}
                cx="148"
                cy="150"
                r={r}
                fill="none"
                stroke={neon}
                strokeWidth="3"
                strokeDasharray="82 20 14 8"
              />
            ))}
          </g>
          <circle cx="148" cy="150" r="49" fill={neon} />
          <circle cx="148" cy="150" r="10" fill={ink} />
          <g className="lift">
            <path
              fill={metal}
              d="M215 100V42L274 33V89Q245 120 244 89Q244 76 260 76V57L229 62V104Q200 137 198 107Q198 96 215 100Z"
            />
          </g>
        </g>
      );
    case "community":
      return (
        <g transform="rotate(-18 150 150)">
          <path fill={metal} d="M81 163L101 247H142L123 162Z" />
          <path
            d="M54 112H110L208 64V215L110 170H54Q27 145 54 112Z"
            fill={neon}
          />
          <ellipse cx="208" cy="139" rx="27" ry="76" fill={ink} />
          <path
            className="pulseStar"
            d="M249 111L267 94M253 140H281M249 168L267 183"
            stroke={neon}
            strokeWidth="11"
          />
        </g>
      );
    default:
      return (
        <g>
          <path fill={metal} d="M28 218L150 159L272 218L150 278Z" />
          <path d="M80 228L199 177M104 185L219 238" stroke="#615983" />
          <g className="lift">
            <path
              fill={neon}
              d="M150 224Q69 155 69 104A81 81 0 0 1 231 104Q231 155 150 224Z"
            />
            <circle cx="150" cy="104" r="34" fill={ink} />
          </g>
        </g>
      );
  }
}

export function Diorama({ world }: { world: string }) {
  return (
    <svg
      className="diorama"
      viewBox="0 0 300 300"
      stroke="#141320"
      strokeWidth="6"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        {[
          ["enamel", "#fff", "var(--lime)", "#665c86"],
          ["chrome", "#fff", "#d6e2fe", "#817ca4"],
          ["bread", "#fff4aa", "#ffa333", "#d95820"],
        ].map(([id, a, b, c]) => (
          <linearGradient key={id} id={id} x2=".4" y2="1">
            <stop stopColor={a} />
            <stop offset=".38" stopColor={b} />
            <stop offset="1" stopColor={c} />
          </linearGradient>
        ))}
      </defs>
      <Subject world={world} />
    </svg>
  );
}
