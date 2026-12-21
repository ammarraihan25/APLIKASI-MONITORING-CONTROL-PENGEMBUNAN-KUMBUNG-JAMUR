import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  Keyboard,
  Platform,
  StyleSheet,
  Dimensions,
} from 'react-native';

/**
 * Hook universal untuk mendeteksi tinggi & status keyboard di semua HP
 * (Android 8–16 edge-to-edge, iOS, Web) serta semua keyboard (Gboard,
 * Samsung Keyboard, SwiftKey, Xiaomi/Oppo/Vivo, floating/predictive bar).
 */
export function useKeyboardState() {
  const [state, setState] = useState({ keyboardVisible: false, keyboardHeight: 0 });

  useEffect(() => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined' || !window.visualViewport) return undefined;
      const vv = window.visualViewport;
      const update = () => {
        const kbH = Math.max(0, Math.round(window.innerHeight - (vv.height + vv.offsetTop)));
        const visible = kbH > 80;
        setState({ keyboardVisible: visible, keyboardHeight: visible ? kbH : 0 });
      };
      vv.addEventListener('resize', update);
      vv.addEventListener('scroll', update);
      return () => {
        vv.removeEventListener('resize', update);
        vv.removeEventListener('scroll', update);
      };
    }

    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const changeEvent = Platform.OS === 'ios' ? 'keyboardWillChangeFrame' : null;

    const onShow = (e) => {
      const h = e?.endCoordinates?.height || 0;
      if (h > 40) {
        setState({ keyboardVisible: true, keyboardHeight: h });
      }
    };

    const onHide = () => {
      setState({ keyboardVisible: false, keyboardHeight: 0 });
    };

    const subShow = Keyboard.addListener(showEvent, onShow);
    const subHide = Keyboard.addListener(hideEvent, onHide);
    const subChange = changeEvent
      ? Keyboard.addListener(changeEvent, (e) => {
          const endY = e?.endCoordinates?.screenY;
          const screenH = Dimensions.get('window').height;
          if (typeof endY === 'number' && endY >= screenH - 10) {
            onHide();
          } else {
            onShow(e);
          }
        })
      : null;

    return () => {
      subShow.remove();
      subHide.remove();
      if (subChange) subChange.remove();
    };
  }, []);

  return state;
}

/**
 * Menghitung padding bawah tambahan yang tepat TANPA double-padding,
 * baik ketika OS/Activity sudah me-resize layar (adjustResize / WindowInsets)
 * maupun ketika tidak (Android Dialog Modal, edge-to-edge, iOS).
 */
export function useAdaptiveBottomInset() {
  const { keyboardVisible, keyboardHeight } = useKeyboardState();
  const baseHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const lastWidthRef = useRef(0);
  const [extraBottom, setExtraBottom] = useState(0);
  const [containerHeight, setContainerHeight] = useState(Dimensions.get('window').height);

  const recompute = useCallback(
    (h, kbVisible, kbHeight) => {
      if (!kbVisible || kbHeight <= 0) {
        setExtraBottom(0);
        return;
      }
      const base = baseHeightRef.current || h || Dimensions.get('window').height;
      const alreadyShrunk = Math.max(0, base - h);
      const maxCap = Math.max(0, Dimensions.get('window').height * 0.65);
      const needed = Math.min(Math.max(0, kbHeight - alreadyShrunk), maxCap);
      setExtraBottom(needed);
    },
    []
  );

  const onLayout = useCallback(
    (e) => {
      const { width, height } = e.nativeEvent.layout;
      if (height <= 0) return;

      if (Math.abs(width - lastWidthRef.current) > 20) {
        lastWidthRef.current = width;
        baseHeightRef.current = height;
      }

      currentHeightRef.current = height;
      setContainerHeight(height);

      if (!keyboardVisible) {
        baseHeightRef.current = height;
        setExtraBottom(0);
      } else {
        recompute(height, keyboardVisible, keyboardHeight);
      }
    },
    [keyboardVisible, keyboardHeight, recompute]
  );

  useEffect(() => {
    const h = currentHeightRef.current || Dimensions.get('window').height;
    recompute(h, keyboardVisible, keyboardHeight);
  }, [keyboardVisible, keyboardHeight, recompute]);

  const visibleHeight = Math.max(220, containerHeight - extraBottom);

  return {
    keyboardVisible,
    keyboardHeight,
    extraBottom,
    visibleHeight,
    onLayout,
  };
}

/**
 * Wrapper Modal yang selalu aman dari keyboard HP di semua Android & iOS.
 * - variant="sheet": Bottom sheet menempel bawah (AkunScreen modals)
 * - variant="center": Kartu tengah layar (LoginScreen modals)
 */
export function KeyboardSafeModalOverlay({
  variant = 'sheet',
  sheetStyle,
  contentStyle,
  onBackdropPress,
  children,
}) {
  const { keyboardVisible, extraBottom, visibleHeight, onLayout } = useAdaptiveBottomInset();
  const scrollRef = useRef(null);

  const handleBackdrop = () => {
    if (keyboardVisible) {
      Keyboard.dismiss();
      return;
    }
    if (onBackdropPress) onBackdropPress();
  };

  const maxCardHeight = Math.max(220, visibleHeight - (variant === 'center' ? 40 : 28));

  return (
    <View
      onLayout={onLayout}
      style={[
        styles.overlay,
        variant === 'center' ? styles.overlayCenter : styles.overlaySheet,
        { paddingBottom: variant === 'center' ? Math.max(16, extraBottom + 12) : extraBottom },
      ]}
    >
      <Pressable style={StyleSheet.absoluteFill} onPress={handleBackdrop} />
      <View
        style={[
          variant === 'center' ? styles.cardWrap : styles.sheetWrap,
          sheetStyle,
          { maxHeight: maxCardHeight },
        ]}
      >
        <ScrollView
          ref={scrollRef}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
          contentContainerStyle={[
            variant === 'center' ? styles.cardContent : styles.sheetContent,
            keyboardVisible && styles.contentWithKeyboard,
            contentStyle,
          ]}
        >
          {children}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.48)',
  },
  overlaySheet: {
    justifyContent: 'flex-end',
    paddingTop: 20,
  },
  overlayCenter: {
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingTop: 20,
  },
  sheetWrap: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
  },
  cardWrap: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    overflow: 'hidden',
    elevation: 6,
  },
  sheetContent: {
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 28 : 22,
  },
  cardContent: {
    padding: 22,
  },
  contentWithKeyboard: {
    paddingBottom: 18,
  },
});
