import { Component, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { captureError } from '@/lib/log';

type Props = { children: ReactNode };
type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    captureError(error, { componentStack: info.componentStack });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <View className="flex-1 items-center justify-center gap-3 bg-white p-6">
        <Text className="text-lg font-sans-semibold text-ink">Something went wrong</Text>
        <Text className="text-center text-muted">{error.message}</Text>
        <Pressable
          className="mt-2 rounded-lg bg-brand px-5 py-2.5 active:opacity-80"
          onPress={() => this.setState({ error: null })}
        >
          <Text className="font-sans-semibold text-white">Try again</Text>
        </Pressable>
      </View>
    );
  }
}
