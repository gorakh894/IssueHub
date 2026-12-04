import { motion } from 'motion/react';
import { STATUS_CONFIG } from '../utils/constants';
import { DURATION, EASE } from './animations/animationVariants';

const StatusBadge = ({ status }) => {
  const config = STATUS_CONFIG[status];

  if (!config) {
    return <span className="badge badge-secondary">Unknown</span>;
  }

  return (
    <motion.span
      key={status}
      initial={{ opacity: 0.7, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: DURATION.fast, ease: EASE }}
      className={`badge transition-colors duration-200 ${config.badgeColor}`}
    >
      {config.label}
    </motion.span>
  );
};

export default StatusBadge;
