import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Easing,
  Pressable,
  Platform,
  Dimensions,
} from 'react-native';

const { width: SCREEN_W } = Dimensions.get('window');
const BADGE_SIZE = Math.min(Math.max(Math.round(SCREEN_W * 0.44), 160), 210);
const BADGE_RADIUS = Math.round(BADGE_SIZE * 0.28);
const PROGRESS_W = 136;

const FONT_FAMILY = Platform.select({
  web: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  default: undefined,
});

const SPORES = [
  { size: 14, left: '22%', top: '57%', delay: 150 },
  { size: 10, left: '72%', top: '52%', delay: 420 },
  { size: 18, left: '30%', top: '34%', delay: 280 },
  { size: 11, left: '68%', top: '31%', delay: 680 },
  { size: 13, left: '16%', top: '44%', delay: 820 },
  { size: 16, left: '78%', top: '42%', delay: 520 },
];

export default function SplashScreen({ onFinish }) {
  const dismissedRef = useRef(false);

  // Container exit transition
  const screenOpacity = useRef(new Animated.Value(1)).current;
  const screenScale = useRef(new Animated.Value(1)).current;

  // Badge pop & float
  const badgeOpacity = useRef(new Animated.Value(0)).current;
  const badgeScale = useRef(new Animated.Value(0.55)).current;
  const badgeRotate = useRef(new Animated.Value(-5)).current;
  const badgeFloat = useRef(new Animated.Value(0)).current;

  // Glossy sheen sweep
  const sheenX = useRef(new Animated.Value(-BADGE_SIZE * 1.4)).current;

  // Halos
  const halo1 = useRef(new Animated.Value(0)).current;
  const halo2 = useRef(new Animated.Value(0)).current;

  // Text & Progress
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(16)).current;
  const subOpacity = useRef(new Animated.Value(0)).current;
  const subY = useRef(new Animated.Value(12)).current;
  const progressOpacity = useRef(new Animated.Value(0)).current;
  const progressVal = useRef(new Animated.Value(0)).current;

  // Spores
  const sporeAnims = useRef(SPORES.map(() => new Animated.Value(0))).current;

  const dismiss = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    Animated.parallel([
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(screenScale, {
        toValue: 1.04,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (onFinish) onFinish();
    });
  };

  useEffect(() => {
    // 1. Pop-in badge
    Animated.parallel([
      Animated.timing(badgeOpacity, {
        toValue: 1,
        duration: 380,
        delay: 80,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(badgeScale, {
        toValue: 1,
        delay: 80,
        friction: 5.5,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.spring(badgeRotate, {
        toValue: 0,
        delay: 80,
        friction: 6,
        tension: 70,
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Gentle floating loop
    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(badgeFloat, {
          toValue: -6,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(badgeFloat, {
          toValue: 0,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    const floatTimeout = setTimeout(() => floatLoop.start(), 750);

    // 3. Diagonal glossy sheen sweep once
    Animated.timing(sheenX, {
      toValue: BADGE_SIZE * 1.5,
      duration: 980,
      delay: 700,
      easing: Easing.inOut(Easing.cubic),
      useNativeDriver: true,
    }).start();

    // 4. Expanding soft halo rings
    const makeHaloLoop = (anim, delayMs) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delayMs),
          Animated.timing(anim, {
            toValue: 1,
            duration: 1850,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );
    const h1 = makeHaloLoop(halo1, 280);
    const h2 = makeHaloLoop(halo2, 920);
    h1.start();
    h2.start();

    // 5. Delicate floating spores
    const sporeLoops = sporeAnims.map((anim, i) => {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.delay(SPORES[i].delay),
          Animated.timing(anim, {
            toValue: 1,
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return loop;
    });

    // 6. Staggered title & subtitle entrance
    Animated.parallel([
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 560,
        delay: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(titleY, {
        toValue: 0,
        duration: 600,
        delay: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(subOpacity, {
        toValue: 1,
        duration: 580,
        delay: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(subY, {
        toValue: 0,
        duration: 620,
        delay: 600,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // 7. Thin loading progress bar
    Animated.parallel([
      Animated.timing(progressOpacity, {
        toValue: 1,
        duration: 380,
        delay: 680,
        useNativeDriver: true,
      }),
      Animated.timing(progressVal, {
        toValue: 1,
        duration: 1850,
        delay: 540,
        easing: Easing.bezier(0.32, 0.72, 0.24, 1),
        useNativeDriver: true,
      }),
    ]).start();

    // 8. Auto-dismiss after ~2.6s
    const autoTimer = setTimeout(dismiss, 2600);

    return () => {
      clearTimeout(floatTimeout);
      clearTimeout(autoTimer);
      floatLoop.stop();
      h1.stop();
      h2.stop();
      sporeLoops.forEach((l) => l.stop());
    };
  }, []);

  const rotateInterpolate = badgeRotate.interpolate({
    inputRange: [-5, 0],
    outputRange: ['-5deg', '0deg'],
  });

  const barTranslateX = progressVal.interpolate({
    inputRange: [0, 1],
    outputRange: [-PROGRESS_W / 2, 0],
  });

  const renderHalo = (anim) => {
    const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1.32] });
    const opacity = anim.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.48, 0] });
    return (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.halo,
          {
            opacity,
            transform: [{ scale }],
          },
        ]}
      />
    );
  };

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: screenOpacity,
          transform: [{ scale: screenScale }],
        },
      ]}
    >
      <Pressable style={styles.pressFill} onPress={dismiss}>
        {/* Floating Mist / Spore Accents */}
        <View style={styles.sporesLayer} pointerEvents="none">
          {SPORES.map((s, idx) => {
            const anim = sporeAnims[idx];
            const opacity = anim.interpolate({
              inputRange: [0, 0.4, 1],
              outputRange: [0, 0.75, 0],
            });
            const translateY = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [12, -32],
            });
            const scale = anim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.75, 1.1],
            });
            return (
              <Animated.View
                key={idx}
                style={[
                  styles.spore,
                  {
                    width: s.size,
                    height: s.size,
                    borderRadius: s.size / 2,
                    left: s.left,
                    top: s.top,
                    opacity,
                    transform: [{ translateY }, { scale }],
                  },
                ]}
              />
            );
          })}
        </View>

        <View style={styles.center}>
          {/* Squircle Badge + Halo + Sheen */}
          <View style={styles.badgeWrap}>
            {renderHalo(halo1)}
            {renderHalo(halo2)}
            <Animated.View
              style={[
                styles.badge,
                {
                  opacity: badgeOpacity,
                  transform: [
                    { translateY: badgeFloat },
                    { scale: badgeScale },
                    { rotate: rotateInterpolate },
                  ],
                },
              ]}
            >
              <Image
                source={require('../../assets/img/logo-app-maskot.jpg')}
                style={styles.logoImg}
                resizeMode="cover"
              />
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.sheen,
                  {
                    transform: [{ translateX: sheenX }, { skewX: '-22deg' }],
                  },
                ]}
              />
            </Animated.View>
          </View>

          {/* Brand Text */}
          <Animated.Text
            style={[
              styles.title,
              {
                opacity: titleOpacity,
                transform: [{ translateY: titleY }],
              },
            ]}
          >
            TANI JAMUR
          </Animated.Text>

          <Animated.Text
            style={[
              styles.subtitle,
              {
                opacity: subOpacity,
                transform: [{ translateY: subY }],
              },
            ]}
          >
            MONITORING &amp; CONTROL APPLICATION
          </Animated.Text>

          {/* Thin Progress Bar */}
          <Animated.View style={[styles.progressTrack, { opacity: progressOpacity }]}>
            <Animated.View
              style={[
                styles.progressBar,
                {
                  transform: [{ translateX: barTranslateX }, { scaleX: progressVal }],
                },
              ]}
            />
          </Animated.View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    elevation: 50,
    backgroundColor: '#F7F5EE',
  },
  sporesLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  pressFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  spore: {
    position: 'absolute',
    backgroundColor: 'rgba(21, 128, 61, 0.16)',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeWrap: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  halo: {
    position: 'absolute',
    width: BADGE_SIZE + 10,
    height: BADGE_SIZE + 10,
    borderRadius: BADGE_RADIUS + 8,
    borderWidth: 2,
    borderColor: 'rgba(15, 90, 43, 0.25)',
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: BADGE_RADIUS,
    overflow: 'hidden',
    backgroundColor: '#0F5E2B',
    elevation: 14,
    shadowColor: '#0A4420',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.24,
    shadowRadius: 24,
  },
  logoImg: {
    width: '100%',
    height: '100%',
    transform: [{ scale: 1.12 }],
  },
  sheen: {
    position: 'absolute',
    top: -40,
    bottom: -40,
    width: Math.round(BADGE_SIZE * 0.42),
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  title: {
    fontFamily: FONT_FAMILY,
    fontSize: 32,
    fontWeight: '800',
    color: '#0E5A2A',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONT_FAMILY,
    marginTop: 7,
    fontSize: 11.2,
    fontWeight: '700',
    color: '#14632E',
    letterSpacing: 1.6,
    textAlign: 'center',
  },
  progressTrack: {
    marginTop: 28,
    width: PROGRESS_W,
    height: 3.5,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 90, 43, 0.14)',
    overflow: 'hidden',
  },
  progressBar: {
    width: PROGRESS_W,
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#15803D',
  },
});
