import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { loginPetani } from '../services/api';

const FONT_FAMILY = Platform.select({
  web: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  default: undefined,
});

/**
 * HALAMAN 00: MASUK / LOGIN AKUN PETANI
 */
export default function LoginScreen({ onLoginSuccess }) {
  const [username, setUsername] = useState('petani_jamur_klp6');
  const [password, setPassword] = useState('jamurklp6');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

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
    } else {
      Alert.alert('Login Gagal', result.message || 'Periksa kembali akun Anda.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Aksen Visual Dekoratif Lembut */}
        <View style={styles.decorCircleTop} />
        <View style={styles.decorCircleBottom} />
        {/* Bagian Logo & Identitas */}
        <View style={styles.brandSection}>
          <View style={styles.logoBadge}>
            <Image
              source={require('../../assets/img/logo_appheader.png')}
              style={styles.logoImg}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.brandTitle}>Tani Jamur</Text>
          <Text style={styles.brandCaption}>
            Sistem Monitoring &amp; Kontrol Pengembunan Kumbung
          </Text>
        </View>

        {/* Kartu Form Login */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.heading}>Masuk Akun Petani</Text>
            <Text style={styles.subtitle}>
              Silakan masuk untuk memantau suhu &amp; kontrol kumbung.
            </Text>
          </View>

          {/* Input Username */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Username / ID Petani</Text>
            <View style={styles.inputBox}>
              <Ionicons name="person-outline" size={18} color="#64748B" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="petani_jamur_klp6"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
              />
            </View>
          </View>

          {/* Input Password */}
          <View style={styles.formGroup}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Password</Text>
              <TouchableOpacity
                onPress={() =>
                  Alert.alert('Info Akun Default', 'Username: petani_jamur_klp6\nPassword: jamurklp6')
                }
              >
                <Text style={styles.linkText}>Lupa Password?</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.inputBox}>
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color="#64748B"
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••••••"
                placeholderTextColor="#94A3B8"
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

          {/* Tombol Masuk */}
          <TouchableOpacity
            style={[styles.btnPrimary, loading && { opacity: 0.7 }]}
            onPress={handleLogin}
            disabled={loading}
            activeOpacity={0.88}
          >
            <Text style={styles.btnPrimaryText}>
              {loading ? 'Memeriksa Akun...' : 'Masuk ke Kumbung'}
            </Text>
            {!loading && <Ionicons name="arrow-forward" size={17} color="#FFFFFF" />}
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>Project Base Learning by Politeknik Indonusa </Text>
      </ScrollView>
    </KeyboardAvoidingView>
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
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 32,
  },
  brandSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 104,
    height: 104,
    borderRadius: 26,
    backgroundColor: '#167A3D',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#167A3D',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  },
  logoImg: {
    width: 78,
    height: 78,
  },
  brandTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 25,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  brandCaption: {
    fontFamily: FONT_FAMILY,
    fontSize: 12.5,
    fontWeight: '500',
    color: '#64748B',
    textAlign: 'center',
    marginTop: 5,
    lineHeight: 18,
    paddingHorizontal: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 16,
  },
  cardHeader: {
    marginBottom: 20,
  },
  heading: {
    fontFamily: FONT_FAMILY,
    fontSize: 18.5,
    fontWeight: '700',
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
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 7,
  },
  linkText: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    fontWeight: '600',
    color: '#16A34A',
    marginBottom: 7,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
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
});