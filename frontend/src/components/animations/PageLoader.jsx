import { motion } from 'motion/react';
import SkeletonLoader from '../SkeletonLoader';
import LoadingSpinner from '../LoadingSpinner';
import { fadeInVariants } from './animationVariants';

const PageLoader = ({ type = 'dashboard', message = '' }) => {
  if (type === 'spinner') {
    return (
      <motion.div
        variants={fadeInVariants}
        initial="initial"
        animate="animate"
        className="flex flex-col items-center justify-center h-80 gap-3"
      >
        <LoadingSpinner size="xl" />
        {message && <p className="text-sm text-gray-500">{message}</p>}
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={fadeInVariants}
      initial="initial"
      animate="animate"
      className="space-y-6"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonLoader key={i} type="stat-card" count={1} />
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <SkeletonLoader type="card" count={2} />
        <SkeletonLoader type="list-item" count={3} />
      </div>
    </motion.div>
  );
};

export default PageLoader;
