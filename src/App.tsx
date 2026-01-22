import { useEffect, useState } from "react";

import { useAutoAnimate } from "@formkit/auto-animate/react";

import "./App.css";

// Accessibility mode types
type Pattern = "diagonal" | "dots" | "grid" | "horizontal";
type BorderShape = "circle" | "square" | "triangle";

type IndicatorConfig = {
  pattern: Pattern;
  border: BorderShape;
};

const colorDefinitions = [
  {
    label: "Couleur A",
    normal: "#1b94d0",
    colorblind: "#0072B2",
  },
  {
    label: "Couleur B",
    normal: "#799600",
    colorblind: "rgb(255 176 0)",
  },
  {
    label: "Couleur C",
    normal: "#e43074",
    colorblind: "rgb(255 63 170)",
  },
];

const defaultIndicators: IndicatorConfig[] = [
  { pattern: "diagonal", border: "circle" },
  { pattern: "dots", border: "square" },
  { pattern: "grid", border: "triangle" },
];

const makePoints = (colorCount: number) => {
  return Array.from({ length: colorCount }, (_, colorIndex) =>
    [1, 2, 3].map((value) => ({ value, colorIndex })),
  )
    .flat()
    .sort(() => Math.random() - 0.5);
};

const levelPatterns = ["C", "N", "CoN", "!CoN", "Co!N", "!Co!N", "!!Co!N"];

const makeChallenge = (pattern: string, colorCount: number) => {
  return {
    globalNot: pattern.match(/!!/) && Math.random() < 0.5,
    colorNot: pattern.match(/!C/) && Math.random() < 0.5,
    colorIndex:
      pattern.match(/C/) && Math.floor(Math.random() * colorCount),
    operand: pattern.match(/o/) && ["et", "ou"][Math.floor(Math.random() * 2)],
    numberNot: pattern.match(/!N/) && Math.random() < 0.5,
    number: pattern.match(/N/) && Math.ceil(Math.random() * 3),
  };
};

const match = (
  point: ReturnType<typeof makePoints>[0],
  challenge: ReturnType<typeof makeChallenge>,
) => {
  const colorMatch =
    challenge.colorIndex == null ||
    (challenge.colorNot
      ? challenge.colorIndex !== point.colorIndex
      : challenge.colorIndex === point.colorIndex);

  const numberMatch =
    challenge.number == null ||
    (challenge.numberNot
      ? challenge.number !== point.value
      : challenge.number === point.value);

  const globalMatch =
    challenge.operand == null
      ? challenge.colorIndex != null
        ? colorMatch
        : numberMatch
      : challenge.operand === "et"
        ? colorMatch && numberMatch
        : colorMatch || numberMatch;

  return challenge.globalNot ? !globalMatch : globalMatch;
};

function App() {
  const [animationParent] = useAutoAnimate();

  const [level, setLevel] = useState(0);
  const [challenge, setChallenge] = useState(
    makeChallenge(levelPatterns[level], colorDefinitions.length),
  );
  const [points, setPoints] = useState(() =>
    makePoints(colorDefinitions.length),
  );
  const [isColorBlindMode, setIsColorBlindMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showPatterns, setShowPatterns] = useState(true);
  const [showBorders, setShowBorders] = useState(true);
  const indicators = defaultIndicators;
  const [isFinished, setIsFinished] = useState(false);
  const [checkedPoints, setCheckedPoints] = useState<Set<string>>(() => new Set());

  const palette = isColorBlindMode
    ? colorDefinitions.map((color) => color.colorblind)
    : colorDefinitions.map((color) => color.normal);

  const renderColorToken = (colorIndex: number, extraClassName?: string) => {
    const indicator = indicators[colorIndex];
    const indicatorClasses = [
      "indicator-target",
      isColorBlindMode && showPatterns ? `pattern-${indicator.pattern}` : "",
      isColorBlindMode && showBorders ? `shape-${indicator.border}` : "",
    ]
      .filter(Boolean) // Remove empty strings trick
      .join(" ");

    return (
      <span
        className={`color-swatch ${indicatorClasses} ${extraClassName ?? ""}`.trim()}
        style={{ backgroundColor: palette[colorIndex] }}
        aria-label={colorDefinitions[colorIndex].label}
      >
        {isColorBlindMode && showBorders && (
          <>
            <span
              className={`indicator-border shape-${indicator.border}`}
              aria-hidden="true"
            />
          </>
        )}
      </span>
    );
  };

  useEffect(() => {
    console.log(challenge);
    setCheckedPoints(new Set());
    setIsFinished(false);
  }, [challenge]);

  return (
    <>
      <p className="challenge">
        👆 Clique si
        <br />
        {challenge.globalNot && <>pas&nbsp;( </>}
        {challenge.colorNot && <>pas&nbsp;( </>}
        {challenge.colorIndex != null && (
          <span className="color">
            {renderColorToken(challenge.colorIndex)}
          </span>
        )}
        {challenge.colorNot && <>&nbsp;)</>}
        {challenge.operand && <> {challenge.operand} </>}
        {challenge.numberNot && <>pas&nbsp;( </>}
        {challenge.number && challenge.number}
        {challenge.numberNot && <>&nbsp;)</>}
        {challenge.globalNot && <>&nbsp;)</>}
      </p>
      <div ref={animationParent} className="buttons">
        {points.map((point) => (
          <button
            key={`${point.value}-${point.colorIndex}`}
            type="button"
            style={{
              backgroundColor: palette[point.colorIndex],
            }}
            className={`button answer ${isColorBlindMode ? `indicator-target ${showPatterns ? `pattern-${indicators[point.colorIndex].pattern}` : ""} ${showBorders ? `shape-${indicators[point.colorIndex].border}` : ""}` : ""} ${match(point, challenge) ? "right" : "wrong"} ${checkedPoints.has(`${point.value}-${point.colorIndex}`) ? "checked" : ""}`}
            onClick={() => {
              const pointKey = `${point.value}-${point.colorIndex}`;
              setCheckedPoints((current) => {
                const next = new Set(current);
                next.add(pointKey);
                const allRightAnswersChecked = points
                  .filter((candidate) => match(candidate, challenge))
                  .every(
                    (candidate) =>
                      next.has(`${candidate.value}-${candidate.colorIndex}`),
                  );
                setIsFinished(allRightAnswersChecked);
                return next;
              });
            }}
            disabled={isFinished}
          >
            <span className="point-value">{point.value}</span>
            {isColorBlindMode && showBorders && (
              <>
                <span
                  className={`indicator-border shape-${indicators[point.colorIndex].border}`}
                  aria-hidden="true"
                />
              </>
            )}
          </button>
        ))}
        {isFinished ? (
          <button
            type="button"
            style={{
              backgroundColor: "hsl(0 67% 9%)",
              color: "white",
              gridColumn: "2 / 3",
            }}
            className="button"
            onClick={() => {
              const perfect = points
                .filter((candidate) => !match(candidate, challenge))
                .every(
                  (candidate) =>
                    !checkedPoints.has(
                      `${candidate.value}-${candidate.colorIndex}`,
                    ),
                );

              setPoints((current) =>
                [...current].sort(() => Math.random() - 0.5),
              );

              let newLevel = level;

              if (perfect) {
                newLevel = Math.min(levelPatterns.length - 1, level + 1);
              }

              setLevel(newLevel);
              setChallenge(makeChallenge(levelPatterns[newLevel], colorDefinitions.length));
              setIsFinished(false);
            }}
          >
            👆
          </button>
        ) : (
          <button
            type="button"
            style={{
              backgroundColor: "hsl(0 67% 9%)",
              color: "white",
              gridColumn: "2 / 3",
            }}
            className="button"
            onClick={() => {
              const next = new Set(
                points.map((point) => `${point.value}-${point.colorIndex}`),
              );
              setCheckedPoints(next);
              setIsFinished(true);
            }}
          >
            ?!
          </button>
        )}
      </div>
      <div className="accessibility-bar">
        <button
          type="button"
          className={`mode-toggle ${isColorBlindMode ? "active" : ""}`}
          onClick={() => {
            setIsColorBlindMode((current) => {
              const next = !current;
              if (!next) {
                setShowSettings(false);
              }
              return next;
            });
          }}
        >
          Mode daltonien {isColorBlindMode ? "activé" : "désactivé"}
        </button>
        {isColorBlindMode && (
          <button
            type="button"
            className="settings-toggle"
            onClick={() => {
              setShowSettings((current) => !current);
            }}
          >
            Paramètres
          </button>
        )}
      </div>
      {isColorBlindMode && showSettings && (
        <div className="settings-panel" role="dialog" aria-label="Paramètres">
          <p className="settings-title">
            Choisis les indicateurs à afficher
          </p>
          <div className="settings-options">
            <label className="settings-checkbox">
              <input
                type="checkbox"
                checked={showPatterns}
                onChange={(event) => {
                  setShowPatterns(event.target.checked);
                }}
              />
              Motifs
            </label>
            <label className="settings-checkbox">
              <input
                type="checkbox"
                checked={showBorders}
                onChange={(event) => {
                  setShowBorders(event.target.checked);
                }}
              />
              Bordures
            </label>
          </div>
        </div>
      )}
      <footer>
        Inspiré de <a href="https://booleangame.com/">Boolean Game</a>
      </footer>
    </>
  );
}

export default App;
