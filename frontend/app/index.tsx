import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { Colors } from '@/src/theme';
import { useAuth } from '@/src/auth/auth-context';

export default function Index() {
  const { token, isLoading } = useAuth();
  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.surface }}>
        <ActivityIndicator color={Colors.brandPrimary} />
      </View>
    );
  }
  return <Redirect href={token ? '/(tabs)' : '/passcode'} />;
}
