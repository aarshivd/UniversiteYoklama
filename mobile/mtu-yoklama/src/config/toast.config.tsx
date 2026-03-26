import React from 'react';
import { View, Text } from 'react-native';
import type { BaseToastProps } from 'react-native-toast-message';

export const toastConfig = {
  success: (props: BaseToastProps) => (
    <View className="mx-4 p-4 rounded-glass bg-success/90">
      <Text className="text-white font-semibold">{props.text1}</Text>
      {props.text2 ? <Text className="text-white/80 text-sm mt-1">{props.text2}</Text> : null}
    </View>
  ),
  error: (props: BaseToastProps) => (
    <View className="mx-4 p-4 rounded-glass bg-error/90">
      <Text className="text-white font-semibold">{props.text1}</Text>
      {props.text2 ? <Text className="text-white/80 text-sm mt-1">{props.text2}</Text> : null}
    </View>
  ),
  info: (props: BaseToastProps) => (
    <View className="mx-4 p-4 rounded-glass bg-info/90">
      <Text className="text-white font-semibold">{props.text1}</Text>
      {props.text2 ? <Text className="text-white/80 text-sm mt-1">{props.text2}</Text> : null}
    </View>
  ),
};
