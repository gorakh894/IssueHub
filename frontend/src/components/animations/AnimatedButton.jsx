import { motion } from 'motion/react';
import LoadingSpinner from '../LoadingSpinner';
import { DURATION, EASE } from './animationVariants';

const AnimatedButton = ({
  children,
  loading = false,
  disabled = false,
  className = 'btn btn-primary',
  type = 'button',
  onClick,
  ...props
}) => {
  const isDisabled = disabled || loading;

  return (
    <motion.button
      type={type}
      disabled={isDisabled}
      onClick={onClick}
      whileHover={isDisabled ? undefined : { scale: 1.015 }}
      whileTap={isDisabled ? undefined : { scale: 0.98 }}
      transition={{ duration: DURATION.fast, ease: EASE }}
      className={className}
      {...props}
    >
      {loading && <LoadingSpinner size="sm" className="mr-2" />}
      {children}
    </motion.button>
  );
};

export default AnimatedButton;
