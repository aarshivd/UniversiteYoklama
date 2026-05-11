import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '@screens/auth/LoginScreen';
import ForgotPasswordScreen from '@screens/auth/ForgotPasswordScreen';
import ResetPasswordScreen from '@screens/auth/ResetPasswordScreen';
import DeviceBindingScreen from '@screens/auth/DeviceBindingScreen';
import RegisterScreen from '@screens/auth/RegisterScreen';
import ForceChangePasswordScreen from '@screens/auth/ForceChangePasswordScreen';
import DeviceChangeRequestScreen from '@screens/auth/DeviceChangeRequestScreen';
import BackupCodeLoginScreen from '@screens/auth/BackupCodeLoginScreen';

const Stack = createNativeStackNavigator();

export function AuthNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="ResetPassword" component={ResetPasswordScreen} />
      <Stack.Screen name="DeviceBinding" component={DeviceBindingScreen} />
      <Stack.Screen name="ForceChangePassword" component={ForceChangePasswordScreen} />
      <Stack.Screen name="DeviceChangeRequest" component={DeviceChangeRequestScreen} />
      <Stack.Screen name="BackupCodeLogin" component={BackupCodeLoginScreen} />
    </Stack.Navigator>
  );
}
