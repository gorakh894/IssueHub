import { FileQuestion, SearchX, Inbox, AlertCircle, Plus } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { LottieLight as Lottie } from 'lottie-react';
import { emptyStateAnimationData } from './animations/emptyStateLottie';
import { DURATION, EASE } from './animations/animationVariants';

const EmptyState = ({
  type = 'no-data',
  title,
  message,
  actionLabel,
  onAction,
  icon: CustomIcon,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();

  const getDefaultContent = () => {
    switch (type) {
      case 'no-issues':
        return {
          icon: Inbox,
          title: 'No Issues Yet',
          message: 'Get started by creating your first issue. Click the button below to report a problem.',
          actionLabel: 'Create Issue',
        };
      case 'no-results':
        return {
          icon: SearchX,
          title: 'No Results Found',
          message: "We couldn't find any matches for your search. Try adjusting your filters or search terms.",
          actionLabel: 'Clear Filters',
        };
      case 'no-notifications':
        return {
          icon: Inbox,
          title: 'No Notifications',
          message: "You're all caught up! There are no new notifications at the moment.",
          actionLabel: null,
        };
      case 'error':
        return {
          icon: AlertCircle,
          title: 'Something Went Wrong',
          message: 'We encountered an error loading this content. Please try again later.',
          actionLabel: 'Try Again',
        };
      default:
        return {
          icon: FileQuestion,
          title: 'No Data Available',
          message: 'There is no data to display at this time.',
          actionLabel: null,
        };
    }
  };

  const defaults = getDefaultContent();
  const Icon = CustomIcon || defaults.icon;
  const finalTitle = title || defaults.title;
  const finalMessage = message || defaults.message;
  const finalActionLabel = actionLabel !== undefined ? actionLabel : defaults.actionLabel;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION.normal, ease: EASE }}
      className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}
    >
      <div className="relative mb-4 w-28 h-28 flex items-center justify-center">
        {!prefersReduced && (
          <Lottie
            src={emptyStateAnimationData}
            autoplay
            loop
            className="w-28 h-28 pointer-events-none"
          />
        )}
        <div
          className={`${
            prefersReduced ? 'p-6 bg-gray-100 rounded-full' : 'absolute inset-0 flex items-center justify-center'
          }`}
        >
          <Icon className="w-9 h-9 text-primary-600/80" />
        </div>
      </div>

      <h3 className="text-xl font-semibold text-gray-900 mb-2">{finalTitle}</h3>
      <p className="text-gray-600 mb-6 max-w-md">{finalMessage}</p>

      {finalActionLabel && onAction && (
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          transition={{ duration: DURATION.fast, ease: EASE }}
          onClick={onAction}
          className="inline-flex items-center gap-2 bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700 transition-colors shadow-md hover:shadow-lg"
        >
          <Plus className="w-5 h-5" />
          {finalActionLabel}
        </motion.button>
      )}
    </motion.div>
  );
};

export default EmptyState;
