import { Component } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { captureError } from '@/lib/error-monitoring';

export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorText: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorText: String(error?.message || 'Beklenmeyen bir hata olustu.'),
    };
  }

  componentDidCatch(error, info) {
    captureError(error, {
      source: 'react_error_boundary',
      isFatal: true,
      componentStack: info?.componentStack || null,
    });
  }

  handleReload = () => {
    this.setState({ hasError: false, errorText: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.wrap}>
        <Text style={styles.title}>Bir hata olustu</Text>
        <Text style={styles.sub}>{this.state.errorText}</Text>
        <Pressable onPress={this.handleReload} style={({ pressed }) => [styles.btn, pressed && { opacity: 0.88 }]}>
          <Text style={styles.btnText}>Tekrar dene</Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    backgroundColor: '#F7FBF9',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 10,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#214F42',
    textAlign: 'center',
  },
  sub: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5B796F',
    textAlign: 'center',
  },
  btn: {
    marginTop: 8,
    minHeight: 42,
    borderRadius: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F7A63',
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
