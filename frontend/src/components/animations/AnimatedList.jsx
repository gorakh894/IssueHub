import { motion } from 'motion/react';
import { staggerContainerVariants, staggerItemVariants } from './animationVariants';

export const AnimatedList = ({ children, className = '' }) => {
  return (
    <motion.div
      variants={staggerContainerVariants}
      initial="initial"
      animate="animate"
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const AnimatedListItem = ({ children, className = '' }) => {
  return (
    <motion.div variants={staggerItemVariants} className={className}>
      {children}
    </motion.div>
  );
};

export default AnimatedList;
