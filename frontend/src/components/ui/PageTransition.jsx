import { motion } from 'framer-motion';
import { fadeInUp } from '../../utils/animations';

export default function PageTransition({ children }) {
  return (
    <motion.div
      variants={fadeInUp}
      initial="initial"
      animate="animate"
      exit="exit"
      className="w-full"
    >
      {children}
    </motion.div>
  );
}
