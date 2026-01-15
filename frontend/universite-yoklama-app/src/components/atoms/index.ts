// Atoms - Atomic Design System Base Components
// Auto-generated barrel export file

export * from './Avatar';
export * from './Badge';

// Button exports (IconButton comes from here)
export {
  Button,
  buttonVariants,
  type ButtonProps,
  IconButton,
  type IconButtonProps,
  ButtonGroup,
  type ButtonGroupProps,
} from './Button';

export * from './Checkbox';
export * from './CodeInput';
export * from './Combobox';
export * from './DatePicker';
export * from './Divider';

// Icon exports (rename IconButton to avoid conflict)
export {
  Icon,
  AnimatedIcon,
  IconContainer,
  type IconProps,
  type AnimatedIconProps,
  type IconContainerProps,
  IconButton as IconContainerButton,
  type IconButtonProps as IconContainerButtonProps,
  iconVariants,
  iconContainerVariants,
} from './Icon';

export * from './Input';
export * from './Label';

// MultiSelect from dedicated component (not from Select)
export {
  MultiSelect,
  type MultiSelectProps,
  type MultiSelectOption,
} from './MultiSelect';

export * from './NumberInput';
export * from './PasswordStrength';
export * from './ProgressBar';
export * from './RadioGroup';
export * from './RangeSlider';
export * from './SearchInput';

// Select exports (exclude MultiSelect to avoid conflict)
export {
  Select,
  selectVariants,
  type SelectProps,
  type SelectOption,
} from './Select';

export * from './Skeleton';
export * from './Slider';
export * from './Spinner';
export * from './Switch';
export * from './TagInput';
export * from './Textarea';
export * from './TimePicker';
export * from './Tooltip';
