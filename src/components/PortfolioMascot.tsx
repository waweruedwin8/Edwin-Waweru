import { Heart } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { useMascotReactions } from "./useMascotReactions";
import "./portfolio-mascot.css";

const hearts = [
  { x: -3.5, y: -1.8, rotation: -24, delay: 40 },
  { x: -2.6, y: -3.7, rotation: -18, delay: 115 },
  { x: -0.6, y: -4.4, rotation: -13, delay: 15 },
  { x: 1.4, y: -4.1, rotation: 13, delay: 105 },
  { x: 3.3, y: -3.2, rotation: 25, delay: 75 },
  { x: 4.0, y: -0.9, rotation: 30, delay: 140 },
  { x: 3.0, y: 1.2, rotation: 20, delay: 25 },
  { x: -3.1, y: 1.4, rotation: -29, delay: 105 },
];

export function PortfolioMascot() {
  const button = useRef<HTMLButtonElement>(null);
  const nextBurst = useRef(0);
  const dismissHearts = useRef<ReturnType<typeof setTimeout>>(undefined);
  const dismissBlush = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [burst, setBurst] = useState(0);
  const [blushing, setBlushing] = useState(false);
  useMascotReactions(button);

  useEffect(() => {
    return () => {
      clearTimeout(dismissHearts.current);
      clearTimeout(dismissBlush.current);
    };
  }, []);

  function showBlush(duration: number) {
    clearTimeout(dismissBlush.current);
    setBlushing(true);
    dismissBlush.current = setTimeout(() => setBlushing(false), duration);
  }

  function blushOnTouch(event: PointerEvent<HTMLButtonElement>) {
    if (event.pointerType === "touch" || event.pointerType === "pen") {
      showBlush(900);
    }
  }

  function showHearts() {
    clearTimeout(dismissHearts.current);
    setBurst(++nextBurst.current);
    showBlush(1_650);
    dismissHearts.current = setTimeout(() => setBurst(0), 1_650);
  }

  return (
    <div className="portfolio-mascot">
      <button
        ref={button}
        type="button"
        className="portfolio-mascot-button"
        aria-label="Make the portfolio mascot smile and show hearts"
        data-blush={blushing ? "true" : undefined}
        data-cheering={burst ? "true" : undefined}
        onPointerDown={blushOnTouch}
        onClick={showHearts}
      >
        <span className="mascot-avatar" aria-hidden="true">
          <span className="mascot-headband" />
          <span className="mascot-face">
            <span className="mascot-eye mascot-eye-left">
              <span className="mascot-pupil" />
              <Heart className="mascot-love-eye" />
              <span className="mascot-tear" />
            </span>
            <span className="mascot-eye mascot-eye-right">
              <span className="mascot-pupil" />
              <Heart className="mascot-love-eye" />
              <span className="mascot-tear" />
            </span>
            <span className="mascot-cheek mascot-cheek-left" />
            <span className="mascot-cheek mascot-cheek-right" />
            <span className="mascot-mouth" />
          </span>
          <span className="mascot-ear mascot-ear-left" />
          <span className="mascot-ear mascot-ear-right" />
        </span>
        {burst !== 0 && (
          <span className="mascot-hearts" aria-hidden="true" key={burst}>
            {hearts.map(({ x, y, rotation, delay }) => (
              <span
                className="mascot-heart"
                key={x}
                style={
                  {
                    "--heart-x": x,
                    "--heart-y": y,
                    "--heart-rotation": `${rotation}deg`,
                    "--heart-delay": `${delay}ms`,
                  } as CSSProperties
                }
              >
                <Heart />
              </span>
            ))}
          </span>
        )}
      </button>
      <span className="sr-only" role="status">
        {burst ? "The mascot blushes and shows heart-shaped eyes." : ""}
      </span>
    </div>
  );
}
