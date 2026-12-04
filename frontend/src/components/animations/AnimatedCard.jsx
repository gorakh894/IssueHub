import { motion } from 'motion/react';
import { EASE, DURATION } from './animationVariants';

const AnimatedCard = ({
  children,
  className = '',
  index = 0,
  delay,
  hover = false,
  onClick,
  ...props
}) => {
  const computedDelay = delay !== undefined ? delay : Math.min(index * 0.045, 0.25);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.normal, delay: computedDelay, ease: EASE }}
      whileHover={
        hover
          ? {
              y: -2,
              transition: { duration: DURATION.fast, ease: EASE },
            }
          : undefined
      }
      onClick={onClick}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
};

export default AnimatedCard;
