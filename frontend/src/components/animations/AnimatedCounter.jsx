import { useEffect, useRef, useState } from 'react';
import { animate, useInView, useReducedMotion } from 'motion/react';

/**
 * Animates numeric values (including formatted strings like "98%", "24h", "500+")
 * from 0 to their actual value while preserving exact non-numeric strings like "N/A".
 */
const AnimatedCounter = ({ value, duration = 0.7, decimals = 0, suffix = '', prefix = '' }) => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const prefersReduced = useReducedMotion();

  const raw = String(value ?? '0').trim();
  const match = raw.match(/^([^0-9.-]*)(-?\d+(?:\.\d+)?)(.*)$/);
  const numericTarget = match ? parseFloat(match[2]) : null;
  const inferredPrefix = match ? match[1] : prefix;
  const inferredSuffix = match ? match[3] : suffix;
  const inferredDecimals =
    decimals > 0
      ? decimals
      : match && match[2].includes('.')
      ? match[2].split('.')[1].length
      : 0;

  const [display, setDisplay] = useState(() =>
    numericTarget === null || prefersReduced ? raw : `${inferredPrefix}0${inferredSuffix}`
  );

  useEffect(() => {
    if (numericTarget === null) {
      setDisplay(raw);
      return;
    }
    if (prefersReduced) {
      setDisplay(`${inferredPrefix}${numericTarget.toFixed(inferredDecimals)}${inferredSuffix}`);
      return;
    }
    if (!inView) return;

    const controls = animate(0, numericTarget, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        const formatted =
          inferredDecimals > 0
            ? latest.toFixed(inferredDecimals)
            : Math.round(latest).toString();
        setDisplay(`${inferredPrefix}${formatted}${inferredSuffix}`);
      },
      onComplete: () => {
        setDisplay(
          `${inferredPrefix}${
            inferredDecimals > 0 ? numericTarget.toFixed(inferredDecimals) : Math.round(numericTarget)
          }${inferredSuffix}`
        );
      },
    });

    return () => controls.stop();
  }, [raw, numericTarget, inView, prefersReduced, duration, inferredDecimals, inferredPrefix, inferredSuffix]);

  return <span ref={ref}>{display}</span>;
};

export default AnimatedCounter;
