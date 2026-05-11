import * as Haptics from 'expo-haptics';
import { useSharedValue, withSpring } from 'react-native-reanimated';

export function useScalePress(onPress?: () => void) {
  const scale = useSharedValue(1);

  const onPressIn = () => {
    scale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
  };

  const onPressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 300 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  return { scale, onPressIn, onPressOut, handlePress };
}
