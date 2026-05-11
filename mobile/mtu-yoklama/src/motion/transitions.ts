import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';

export const slideFromRight: NativeStackNavigationOptions = {
  animation: 'slide_from_right',
  animationDuration: 280,
};

export const slideFromBottom: NativeStackNavigationOptions = {
  animation: 'slide_from_bottom',
  animationDuration: 320,
};

export const fadeTransition: NativeStackNavigationOptions = {
  animation: 'fade',
  animationDuration: 250,
};

export const modalTransition: NativeStackNavigationOptions = {
  animation: 'slide_from_bottom',
  animationDuration: 350,
  presentation: 'modal',
};
