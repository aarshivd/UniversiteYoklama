import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface Step {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
}

export interface FormStepperProps {
  steps: Step[];
  currentStep: number;
  onStepClick?: (stepIndex: number) => void;
  variant?: 'default' | 'compact';
  orientation?: 'horizontal' | 'vertical';
  allowClickableSteps?: boolean;
  className?: string;
}

export function FormStepper({
  steps,
  currentStep,
  onStepClick,
  variant = 'default',
  orientation = 'horizontal',
  allowClickableSteps = false,
  className,
}: FormStepperProps) {
  const handleStepClick = (index: number) => {
  
    if (allowClickableSteps && onStepClick && index <= currentStep) {
      onStepClick(index);
    }
  };

  const isStepComplete = (index: number) => index < currentStep;
  const isStepCurrent = (index: number) => index === currentStep;
  const isStepUpcoming = (index: number) => index > currentStep;

  const renderStep = (step: Step, index: number) => {
  
    const complete = isStepComplete(index);
    const current = isStepCurrent(index);
    const clickable = allowClickableSteps && index <= currentStep;

    return (
      <div
        key={step.id}
        className={cn(
          'flex items-center',
          orientation === 'horizontal' ? 'flex-1' : 'w-full'
        )}
      >
        <button
          type="button"
          onClick={() => handleStepClick(index)}
          disabled={!clickable}
          className={cn(
            'flex items-center gap-3 transition-opacity',
            clickable ? 'cursor-pointer' : 'cursor-default',
            !current && !complete && 'opacity-60'
          )}
        >
          {/* Step Number/Icon */}
          <div className="relative">
            <motion.div
              initial={false}
              animate={{
                scale: current ? 1.1 : 1,
              }}
              className={cn(
                'w-10 h-10 rounded-full flex items-center justify-center font-semibold text-sm',
                'border-2 transition-all duration-200',
                complete && 'bg-mtu-turquoise-500 border-mtu-turquoise-500 text-white',
                current && 'bg-mtu-navy-600 border-mtu-navy-600 text-white',
                isStepUpcoming(index) &&
                  'bg-white dark:bg-mtu-navy-900 border-mtu-gray-300 dark:border-mtu-navy-700 text-mtu-gray-500'
              )}
            >
              {complete ? (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                >
                  <Check className="h-5 w-5" />
                </motion.div>
              ) : step.icon ? (
                step.icon
              ) : (
                index + 1
              )}
            </motion.div>

            {current && (
              <motion.div
                layoutId="step-indicator"
                className="absolute inset-0 rounded-full border-2 border-mtu-navy-600"
                initial={false}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              />
            )}
          </div>

          {/* Step Label */}
          {variant === 'default' && (
            <div className={cn(
              'text-left',
              orientation === 'horizontal' && 'hidden sm:block'
            )}>
              <div
                className={cn(
                  'text-sm font-semibold transition-colors',
                  current && 'text-mtu-navy-900 dark:text-white',
                  complete && 'text-mtu-turquoise-600',
                  isStepUpcoming(index) && 'text-mtu-gray-500 dark:text-mtu-gray-400'
                )}
              >
                {step.label}
              </div>
              {step.description && (
                <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">
                  {step.description}
                </div>
              )}
            </div>
          )}
        </button>

        {/* Connector Line */}
        {index < steps.length - 1 && (
          <div
            className={cn(
              'relative',
              orientation === 'horizontal'
                ? 'flex-1 h-0.5 mx-2'
                : 'w-0.5 h-8 ml-5 my-2'
            )}
          >
            <div className="absolute inset-0 bg-mtu-gray-200 dark:bg-mtu-navy-700" />
            <motion.div
              className="absolute inset-0 bg-mtu-turquoise-500"
              initial={false}
              animate={{
                [orientation === 'horizontal' ? 'width' : 'height']:
                  complete ? '100%' : '0%',
              }}
              transition={{ duration: 0.3 }}
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className={cn(
        'w-full',
        orientation === 'horizontal' ? 'flex items-center' : 'flex flex-col',
        className
      )}
    >
      {steps.map((step, index) => renderStep(step, index))}
    </div>
  );
}

// Helper component for step content wrapper
export interface FormStepContentProps {
  children: React.ReactNode;
  className?: string;
}

export function FormStepContent({ children, className }: FormStepContentProps) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
      className={cn('w-full', className)}
    >
      {children}
    </motion.div>
  );
}
