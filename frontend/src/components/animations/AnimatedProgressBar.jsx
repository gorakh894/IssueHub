import { motion } from 'motion/react';
import { EASE } from './animationVariants';

const AnimatedProgressBar = ({
  percentage = 0,
  colorClass = 'bg-blue-600',
  trackClass = 'bg-gray-200',
  heightClass = 'h-2',
  delay = 0.08,
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));

  return (
    <div className={`w-full ${trackClass} rounded-full ${heightClass} overflow-hidden ${className}`}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.55, delay, ease: EASE }}
        className={`${colorClass} ${heightClass} rounded-full`}
      />
    </div>
  );
};

export default AnimatedProgressBar;
