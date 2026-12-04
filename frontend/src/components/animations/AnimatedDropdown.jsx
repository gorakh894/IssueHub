import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { dropdownVariants } from './animationVariants';

const AnimatedDropdown = ({ isOpen, onClose, triggerRef, children, className = '' }) => {
  const menuRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event) => {
      const inMenu = menuRef.current?.contains(event.target);
      const inTrigger = triggerRef?.current?.contains(event.target);
      if (!inMenu && !inTrigger) {
        onClose();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, triggerRef]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={menuRef}
          variants={dropdownVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          style={{ transformOrigin: 'top right' }}
          className={`absolute right-0 mt-2 bg-white rounded-xl shadow-lg border border-gray-200 py-1 z-30 ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AnimatedDropdown;
