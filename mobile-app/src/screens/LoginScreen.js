import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  Animated,
  LayoutAnimation,
  UIManager,
} from 'react-native';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  try {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  } catch (_) {}
}
import { Ionicons } from '@expo/vector-icons';
import { loginPetani, registerPetani, activatePetani, resetPasswordPetani } from '../services/api';
import { KeyboardSafeModalOverlay, useAdaptiveBottomInset } from '../components/KeyboardModalWrapper';

const FONT_FAMILY = Platform.select({
  web: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  default: undefined,
});

/**
 * HALAMAN 00: MASUK / LOGIN AKUN PETANI
 */
export default function LoginScreen({ onLoginSuccess }) {
  const [authTab, setAuthTab] = useState('login'); // 'login' | 'register'
  const [tabsWidth, setTabsWidth] = useState(0);
  const tabIndicator = useRef(new Animated.Value(0)).current;
  const headingOpacity = useRef(new Animated.Value(1)).current;
  const scrollRef = useRef(null);
  const cardYRef = useRef(0);
  const { keyboardVisible, extraBottom, onLayout } = useAdaptiveBottomInset();

  const scrollToForm = useCallback((extraOffset = 0) => {
    const targetY = Math.max(0, cardYRef.current - 20 + extraOffset);
    [80, 240, 420].forEach((delay) => {
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: targetY, animated: true });
      }, delay);
    });
  }, []);

  const switchAuthTab = (nextTab) => {
    if (nextTab === authTab) return;
    LayoutAnimation.configureNext({
      duration: 280,
      create: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
      update: { type: LayoutAnimation.Types.easeInEaseOut },
      delete: { type: LayoutAnimation.Types.easeInEaseOut, property: LayoutAnimation.Properties.opacity },
    });
    Animated.spring(tabIndicator, {
      toValue: nextTab === 'register' ? 1 : 0,
      friction: 7,
      tension: 80,
      useNativeDriver: true,
    }).start();
    Animated.sequence([
      Animated.timing(headingOpacity, { toValue: 0, duration: 110, useNativeDriver: true }),
      Animated.timing(headingOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
    ]).start();
    setAuthTab(nextTab);
  };
  const [namaLengkap, setNamaLengkap] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [loading, setLoading] = useState(false);

  // Modal Aktivasi Kode Rahasia Subscribe
  const [activateModal, setActivateModal] = useState(false);
  const [pendingUsername, setPendingUsername] = useState('');
  const [subscribeCode, setSubscribeCode] = useState('');
  const [activating, setActivating] = useState(false);

  // Modal Lupa Password (Verifikasi dengan Kode Rahasia Subscribe)
  const [resetModal, setResetModal] = useState(false);
  const [resetUsername, setResetUsername] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPw, setResetNewPw] = useState('');
  const [resetting, setResetting] = useState(false);

  const handleResetPassword = async () => {
    if (!resetUsername.trim() || !resetCode.trim() || !resetNewPw) {
      Alert.alert('Perhatian', 'Semua kolom reset password wajib diisi.');
      return;
    }
    if (resetNewPw.length < 6) {
      Alert.alert('Perhatian', 'Password baru minimal 6 karakter.');
      return;
    }
    setResetting(true);
    const result = await resetPasswordPetani({
      username: resetUsername.trim(),
      code: resetCode.trim(),
      new_password: resetNewPw,
    });
    setResetting(false);
    if (result.ok) {
      setResetModal(false);
      setUsername(resetUsername.trim());
      setPassword('');
      Alert.alert('Berhasil', result.message || 'Password berhasil direset!');
    } else {
      Alert.alert('Reset Gagal', result.message || 'Gagal mereset password.');
    }
  };

  const handleLogin = async () => {
    if (!username.trim() || !password) {
      Alert.alert('Perhatian', 'Username dan password wajib diisi.');
      return;
    }
    setLoading(true);
    const result = await loginPetani(username.trim(), password);
    setLoading(false);

    if (result.ok) {
      onLoginSuccess(result.user);
    } else if (result.needs_activation) {
      setPendingUsername(result.username || username.trim());
      setSubscribeCode('');
      setActivateModal(true);
    } else {
      Alert.alert('Login Gagal', result.message || 'Periksa kembali akun Anda.');
    }
  };

  const handleRegister = async () => {
    if (!namaLengkap.trim() || !username.trim() || !password || !confirmPassword) {
      Alert.alert('Perhatian', 'Semua kolom pendaftaran wajib diisi.');
      return;
    }
    if (username.trim().length < 4) {
      Alert.alert('Perhatian', 'Username minimal 4 karakter.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Perhatian', 'Password minimal 6 karakter.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Perhatian', 'Konfirmasi password tidak cocok.');
      return;
    }

    setLoading(true);
    const result = await registerPetani({
      nama_lengkap: namaLengkap.trim(),
      username: username.trim(),
      password,
    });
    setLoading(false);

    if (result.ok) {
      setPendingUsername(result.username || username.trim());
      setSubscribeCode('');
      setActivateModal(true);
    } else {
      Alert.alert('Pendaftaran Gagal', result.message || 'Gagal mendaftarkan akun.');
    }
  };

  const handleActivate = async () => {
    if (!subscribeCode.trim()) {
      Alert.alert('Perhatian', 'Masukkan kode rahasia subscribe.');
      return;
    }
    setActivating(true);
    const result = await activatePetani({
      username: pendingUsername,
      code: subscribeCode.trim(),
    });
    setActivating(false);

    if (result.ok) {
      setActivateModal(false);
      Alert.alert('Aktivasi Berhasil', 'Selamat datang di Tani Jamur!', [
        { text: 'Lanjut', onPress: () => onLoginSuccess(result.user) },
      ]);
    } else {
      Alert.alert('Kode Tidak Valid', result.message || 'Kode rahasia salah.');
    }
  };

  return (
    <View
      style={[styles.container, { paddingBottom: extraBottom }]}
      onLayout={onLayout}
    >
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[
          styles.scrollContent,
          keyboardVisible && { paddingBottom: 140 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Aksen Visual Dekoratif Lembut */}
        <View style={styles.decorCircleTop} />
        <View style={styles.decorCircleBottom} />
        {/* Bagian Logo & Identitas */}
        <View style={styles.brandSection}>
          <Image
            source={require('../../assets/img/logo-login-maskot.png')}
            style={styles.logoImg}
            resizeMode="contain"
          />
          <Text style={styles.brandTitle}>TANI JAMUR</Text>
          <Text style={styles.brandCaption}>MONITORING &amp; CONTROL APPLICATION</Text>
        </View>

        {/* Kartu Form Login / Daftar */}
        <View
          style={styles.card}
          onLayout={(e) => {
            cardYRef.current = e.nativeEvent.layout.y;
          }}
        >
          {/* Underline Tab Masuk / Daftar Akun (Smooth Animated Indicator) */}
          <View
            style={styles.authTabRow}
            onLayout={(e) => setTabsWidth(e.nativeEvent.layout.width)}
          >
            <TouchableOpacity
              style={styles.authTabBtn}
              onPress={() => switchAuthTab('login')}
              activeOpacity={0.75}
            >
              <Text style={[styles.authTabText, authTab === 'login' && styles.authTabTextActive]}>
                Masuk
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.authTabBtn}
              onPress={() => switchAuthTab('register')}
              activeOpacity={0.75}
            >
              <Text style={[styles.authTabText, authTab === 'register' && styles.authTabTextActive]}>
                Daftar Akun
              </Text>
            </TouchableOpacity>
            {tabsWidth > 0 && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.authTabIndicator,
                  {
                    width: tabsWidth / 2,
                    transform: [
                      {
                        translateX: tabIndicator.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0, tabsWidth / 2],
                        }),
                      },
                    ],
                  },
                ]}
              />
            )}
          </View>

          <Animated.View style={[styles.cardHeader, { opacity: headingOpacity }]}>
            <Text style={styles.heading}>
              {authTab === 'login' ? 'Masuk Akun Petani' : 'Buat Akun Petani'}
            </Text>
            <Text style={styles.subtitle}>
              {authTab === 'login'
                ? 'Silakan masuk untuk memantau suhu & kontrol kumbung.'
                : 'Daftar akun baru lalu aktivasi dengan kode subscribe.'}
            </Text>
          </Animated.View>

          {authTab === 'register' && (
            <View style={styles.formGroup}>
              <Text style={styles.label}>Nama Lengkap</Text>
              <View style={[styles.inputBox, focusedField === 'nama' && styles.inputBoxFocused]}>
                <Ionicons
                  name="id-card-outline"
                  size={18}
                  color={focusedField === 'nama' ? '#16A34A' : '#64748B'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  value={namaLengkap}
                  onChangeText={setNamaLengkap}
                  onFocus={() => {
                    setFocusedField('nama');
                    scrollToForm(40);
                  }}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Masukkan nama lengkap"
                  placeholderTextColor="#9CA3AF"
                />
              </View>
            </View>
          )}

          {/* Input Username */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Username / ID Petani</Text>
            <View style={[styles.inputBox, focusedField === 'username' && styles.inputBoxFocused]}>
              <Ionicons
                name="person-outline"
                size={18}
                color={focusedField === 'username' ? '#16A34A' : '#64748B'}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                onFocus={() => {
                  setFocusedField('username');
                  scrollToForm(authTab === 'register' ? 110 : 60);
                }}
                onBlur={() => setFocusedField(null)}
                placeholder="Masukkan username"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Input Password */}
          <View style={styles.formGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Password</Text>
              {authTab === 'login' && (
                <TouchableOpacity
                  onPress={() => {
                    setResetUsername(username.trim());
                    setResetCode('');
                    setResetNewPw('');
                    setResetModal(true);
                  }}
                >
                  <Text style={styles.linkText}>Lupa Password?</Text>
                </TouchableOpacity>
              )}
            </View>
            <View style={[styles.inputBox, focusedField === 'password' && styles.inputBoxFocused]}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={focusedField === 'password' ? '#16A34A' : '#64748B'}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                onFocus={() => {
                  setFocusedField('password');
                  scrollToForm(authTab === 'register' ? 180 : 120);
                }}
                onBlur={() => setFocusedField(null)}
                placeholder={authTab === 'register' ? 'Buat password' : 'Masukkan password'}
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showPassword}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={19}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>
          </View>

          {authTab === 'register' && (
            <View style={styles.formGroup}>
              <Text style={styles.label}>Konfirmasi Password</Text>
              <View style={[styles.inputBox, focusedField === 'confirm' && styles.inputBoxFocused]}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={18}
                  color={focusedField === 'confirm' ? '#16A34A' : '#64748B'}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  onFocus={() => {
                    setFocusedField('confirm');
                    scrollToForm(240);
                  }}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Ulangi password"
                  placeholderTextColor="#9CA3AF"
                  secureTextEntry={!showPassword}
                />
              </View>
            </View>
          )}

          {/* Tombol Masuk / Daftar */}
          <TouchableOpacity
            style={[styles.btnPrimary, loading && { opacity: 0.7 }]}
            onPress={authTab === 'login' ? handleLogin : handleRegister}
            disabled={loading}
            activeOpacity={0.88}
          >
            <Text style={styles.btnPrimaryText}>
              {loading
                ? authTab === 'login'
                  ? 'Memeriksa Akun...'
                  : 'Mendaftarkan Akun...'
                : authTab === 'login'
                ? 'Masuk ke Kumbung'
                : 'Daftar Akun'}
            </Text>
            {!loading && <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />}
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>Project Base Learning by Politeknik Indonusa </Text>
      </ScrollView>

      {/* Modal Aktivasi Kode Rahasia (Simulasi Subscribe) */}
      <Modal
        visible={activateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setActivateModal(false)}
      >
        <KeyboardSafeModalOverlay
          variant="center"
          onBackdropPress={() => setActivateModal(false)}
        >
            <View style={styles.modalIconWrap}>
              <Ionicons name="key" size={26} color="#16A34A" />
            </View>
            <Text style={styles.modalTitle}>Aktivasi Akun Subscribe</Text>
            <Text style={styles.modalSub}>
              Akun <Text style={{ fontWeight: '800', color: '#0F172A' }}>@{pendingUsername}</Text> berhasil
              didaftarkan. Masukkan kode rahasia untuk mengaktifkan akses Tani Jamur:
            </Text>
            <View style={[styles.inputBox, { marginBottom: 14 }]}>
              <Ionicons name="sparkles-outline" size={18} color="#16A34A" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={subscribeCode}
                onChangeText={setSubscribeCode}
                returnKeyType="done"
                onSubmitEditing={handleActivate}
                placeholder="Masukkan kode aktivasi"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
              />
            </View>
            <TouchableOpacity
              style={[styles.btnPrimary, activating && { opacity: 0.7 }]}
              onPress={handleActivate}
              disabled={activating}
            >
              <Text style={styles.btnPrimaryText}>
                {activating ? 'Memverifikasi...' : 'Aktifkan & Masuk'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setActivateModal(false)}
            >
              <Text style={styles.modalCancelText}>Nanti Saja</Text>
            </TouchableOpacity>
        </KeyboardSafeModalOverlay>
      </Modal>

      {/* Modal Lupa Password (Reset dengan Kode Rahasia Subscribe) */}
      <Modal
        visible={resetModal}
        transparent
        animationType="fade"
        onRequestClose={() => setResetModal(false)}
      >
        <KeyboardSafeModalOverlay
          variant="center"
          onBackdropPress={() => setResetModal(false)}
        >
            <View style={styles.modalIconWrap}>
              <Ionicons name="lock-open" size={26} color="#16A34A" />
            </View>
            <Text style={styles.modalTitle}>Reset Password Akun</Text>
            <Text style={styles.modalSub}>
              Masukkan username, kode rahasia subscribe, dan password baru Anda:
            </Text>
            <View style={[styles.inputBox, { marginBottom: 10 }]}>
              <Ionicons name="person-outline" size={18} color="#64748B" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={resetUsername}
                onChangeText={setResetUsername}
                placeholder="Masukkan username"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
              />
            </View>
            <View style={[styles.inputBox, { marginBottom: 10 }]}>
              <Ionicons name="key-outline" size={18} color="#16A34A" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={resetCode}
                onChangeText={setResetCode}
                placeholder="Masukkan kode aktivasi"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
              />
            </View>
            <View style={[styles.inputBox, { marginBottom: 14 }]}>
              <Ionicons name="lock-closed-outline" size={18} color="#64748B" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={resetNewPw}
                onChangeText={setResetNewPw}
                returnKeyType="done"
                onSubmitEditing={handleResetPassword}
                placeholder="Masukkan password baru"
                placeholderTextColor="#9CA3AF"
                secureTextEntry
              />
            </View>
            <TouchableOpacity
              style={[styles.btnPrimary, resetting && { opacity: 0.7 }]}
              onPress={handleResetPassword}
              disabled={resetting}
            >
              <Text style={styles.btnPrimaryText}>
                {resetting ? 'Menyimpan...' : 'Simpan Password Baru'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setResetModal(false)}
            >
              <Text style={styles.modalCancelText}>Batal</Text>
            </TouchableOpacity>
        </KeyboardSafeModalOverlay>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
    decorCircleTop: {
    position: 'absolute',
    top: -60,
    right: -50,
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: '#DCFCE7',
    opacity: 0.65,
  },
  decorCircleBottom: {
    position: 'absolute',
    bottom: -70,
    left: -60,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: '#E0F2FE',
    opacity: 0.6,
  },
  container: {
    flex: 1,
    backgroundColor: '#F2F6F3',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 22,
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 34) + 28 : 52,
    paddingBottom: 32,
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: 22,
    flexShrink: 0,
  },
  logoImg: {
    width: 150,
    height: 150,
    marginBottom: 8,
    flexShrink: 0,
  },
  brandTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 25,
    fontWeight: '800',
    color: '#13753C',
    letterSpacing: 1,
  },
  brandCaption: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    textAlign: 'center',
    letterSpacing: 1.5,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 22,
    borderWidth: 1,
    borderColor: '#DCE6DF',
    elevation: 5,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
  },
  cardHeader: {
    marginBottom: 18,
  },
  heading: {
    fontFamily: FONT_FAMILY,
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 12.5,
    color: '#64748B',
    lineHeight: 18,
  },
  formGroup: {
    marginBottom: 15,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontFamily: FONT_FAMILY,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 7,
  },
  linkText: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    fontWeight: '700',
    color: '#16A34A',
    marginBottom: 7,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.4,
    borderColor: '#CBD5E1',
    borderRadius: 13,
    paddingHorizontal: 14,
    height: 48,
  },
  inputBoxFocused: {
    borderColor: '#16A34A',
    borderWidth: 1.8,
    backgroundColor: '#F0FDF4',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    fontFamily: FONT_FAMILY,
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    color: '#0F172A',
  },
  btnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#16A34A',
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 6,
    elevation: 3,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 10,
  },
  btnPrimaryText: {
    fontFamily: FONT_FAMILY,
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  footer: {
    fontFamily: FONT_FAMILY,
    textAlign: 'center',
    marginTop: 26,
    fontSize: 11.5,
    fontWeight: '500',
    color: '#94A3B8',
    letterSpacing: 0.2,
  },
  authTabRow: {
    position: 'relative',
    flexDirection: 'row',
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
    marginBottom: 18,
  },
  authTabBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
  },
  authTabIndicator: {
    position: 'absolute',
    bottom: -1.5,
    left: 0,
    height: 2.5,
    backgroundColor: '#15803D',
    borderRadius: 999,
  },
  authTabText: {
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  authTabTextActive: {
    color: '#15803D',
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 22,
    elevation: 6,
  },
  modalIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 6,
  },
  modalSub: {
    fontFamily: FONT_FAMILY,
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  modalCancelBtn: {
    alignItems: 'center',
    paddingVertical: 10,
    marginTop: 4,
  },
  modalCancelText: {
    fontFamily: FONT_FAMILY,
    fontSize: 12.5,
    fontWeight: '600',
    color: '#64748B',
  },
});