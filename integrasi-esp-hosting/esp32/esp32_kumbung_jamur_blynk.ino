/*
 * ======================================================================================
 * PROYEK SMART IOT KUMBUNG JAMUR TIRAM — FIRMWARE BLYNK IOT CLOUD + HOSTING DB
 * ======================================================================================
 * Kontroler : ESP32 DevKit V1 (30-Pin)
 * Sensor    : 1 Unit MODUL SENSOR DHT22 (3 PIN: +, OUT/DAT, -) pada GPIO 4
 * Aktuator  : Pompa Misting 220V via Modul Relay 10A pada GPIO 26
 * Display   : Layar LCD 1602 + I2C Backpack (SDA: GPIO 21, SCL: GPIO 22, Alamat: 0x27)
 * Platform  : Blynk IoT Cloud + Database Hosting (kumbungjamurklp6.trpl24ab.com)
 *
 * CATATAN HARDWARE (SESUAI HASIL UJI FISIK DI jamur.ino):
 * - Logika Relay fisik menggunakan RELAY_ON = HIGH dan RELAY_OFF = LOW.
 * - Jeda Cooldown = 30 detik (30000 ms).
 *
 * PEMETAAN VIRTUAL PINS BLYNK:
 * - V1 : Suhu Udara Kumbung (°C)         [Gauge / Value Display]
 * - V2 : Kelembaban Udara (%)            [Gauge / Value Display]
 * - V3 : Mode Kerja (0 = Auto, 1 = Manual) [Switch Widget]
 * - V4 : Misting Control / Pompa (0 = OFF, 1 = ON) [Switch Widget]
 * - V5 : Batas Suhu ON (°C, contoh 28.0)    [Double / Slider]
 * - V6 : Batas Suhu OFF (°C, contoh 26.0)   [Double / Slider]
 * - V7 : Maks Durasi Semprot (detik, 5-3600)[Integer / Slider]
 * ======================================================================================
 */

// --- 1. KONFIGURASI BLYNK IOT CLOUD ---
#define BLYNK_TEMPLATE_ID   "TMPL68X4Q_iNI"
#define BLYNK_TEMPLATE_NAME "New Template"
#define BLYNK_AUTH_TOKEN    "DRz1yuW6X1N7tsC-39DsSSnRx54YlB1b"
#define BLYNK_PRINT Serial

#include <Wire.h>
#include <LiquidCrystal_I2C.h>
#include <DHT.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <BlynkSimpleEsp32.h>
#include <Preferences.h>
#include "soc/soc.h"
#include "soc/rtc_cntl_reg.h"

// --- 2. KONFIGURASI WI-FI LAPANGAN & SERVER HOSTING ---
// WAJIB DIISI SEBELUM UPLOAD KE ESP32:
char ssid[] = "NAMA_WIFI_ANDA";       // Ganti dengan SSID WiFi/Hotspot kumbung
char pass[] = "PASSWORD_WIFI_ANDA";   // Ganti dengan Password WiFi kumbung

const char* hostingUrl = "http://kumbungjamurklp6.trpl24ab.com/kirim_data.php";
const char* intervalUrl = "http://kumbungjamurklp6.trpl24ab.com/api.php?action=get_interval";
const char* hostingApiKey = "KUMBUNG_JAMUR_SECRET_KEY_123";

// --- 3. PINOUT HARDWARE FISIK ESP32 ---
#define DHTPIN        4       // Pin Data Sensor DHT22 (GPIO 4)
#define DHTTYPE       DHT22   // Sensor DHT22 / AM2302
#define RELAY_PIN     26      // Pin Kontrol Relay Pompa 180 PSI (GPIO 26)

// Logika Modul Relay sesuai hardware fisik yang sudah teruji di jamur.ino:
#define RELAY_ON      HIGH    // HIGH = Relay ON (Pompa Menyala)
#define RELAY_OFF     LOW     // LOW  = Relay OFF (Pompa Mati)

// --- 4. AMBANG BATAS SUHU KUMBUNG JAMUR (DINAMIS VIA BLYNK V5 & V6) ---
float tempHotLimit  = 28.0;  // Suhu >= tempHotLimit -> Pompa ON
float tempCoolLimit = 26.0;  // Suhu <= tempCoolLimit -> Pompa OFF

// --- 5. TIMER FAIL-SAFE, COOLDOWN & INTERVAL KIRIM DB DINAMIS ---
unsigned long maxMistDuration       = 60000;  // Maksimal semprot (default 60 detik, via V7)
const unsigned long MIST_COOLDOWN   = 30000;  // Jeda aman 30 detik (anti busuk baglog)
unsigned long dbSendIntervalMs      = 60000;  // Interval kirim ke DB hosting (default 1 menit, sinkron dari Menu Akun)
unsigned long lastDbSendTime        = 0;

Preferences prefs;

DHT dht(DHTPIN, DHTTYPE);
LiquidCrystal_I2C lcd(0x27, 16, 2); // Alamat I2C default 0x27 (atau 0x3F)
BlynkTimer timer;

// --- 6. VARIABEL SISTEM ---
float currentTemp = 0.0;
float currentHumidity = 0.0;
bool isMistingActive = false;
bool manualOverride = false;
int dhtFailCount = 0; // Counter auto-recovery sensor DHT22
unsigned long mistStartTime = 0;
unsigned long lastMistStopTime = 0;
unsigned long lastLcdSecondUpdate = 0;

// Karakter Kustom Baling-Baling & Tetesan Air untuk LCD 1602
byte fanChar[8] = { B00100, B10101, B01110, B11111, B01110, B10101, B00100, B00000 };
byte dropletChar[8] = { B00100, B00100, B01010, B01010, B10001, B10001, B01110, B00000 };

// --- 7. FUNGSI KONTROL POMPA MISTING 220V ---
void startMisting(const char* reason) {
  if (!isMistingActive) {
    digitalWrite(RELAY_PIN, RELAY_ON);
    isMistingActive = true;
    mistStartTime = millis();

    Serial.println();
    Serial.println("==================================================");
    Serial.print(">>> [POMPA 220V AKTIF] "); Serial.println(reason);
    Serial.println(">>> Kontak Relay Menutup: Daya 220V Mengalir.");
    Serial.println(">>> Nozzle Menyemprotkan Kabut Mikro!");
    Serial.println("==================================================");

    if (Blynk.connected()) {
      Blynk.virtualWrite(V4, 1); // Sinkronkan switch Misting Control = ON
    }
  }
}

void stopMisting(const char* reason) {
  if (isMistingActive) {
    digitalWrite(RELAY_PIN, RELAY_OFF);
    isMistingActive = false;
    lastMistStopTime = millis();

    Serial.println();
    Serial.println("--------------------------------------------------");
    Serial.print("<<< [POMPA 220V MATI] "); Serial.println(reason);
    Serial.println("<<< Masa Jeda Aman 30 Detik Dimulai.");
    Serial.println("<<< Menjaga Miselium Baglog Tidak Mengalami Pembusukan.");
    Serial.println("--------------------------------------------------");

    if (Blynk.connected()) {
      Blynk.virtualWrite(V4, 0); // Sinkronkan switch Misting Control = OFF
    }
  }
}

// --- 8. PEMBARUAN LAYAR LCD 1602 (PAS 16 KARAKTER PER BARIS, BAHASA INDONESIA) ---
void updateLCD() {
  // Baris 1 (16 karakter): "SUHU:26°C RH:84%"
  lcd.setCursor(0, 0);
  int tempInt = (int)round(currentTemp);
  int rhInt = (int)round(currentHumidity);
  lcd.print("SUHU:");
  if (tempInt < 10 && tempInt >= 0) lcd.print(" ");
  lcd.print(tempInt);
  lcd.print((char)223); // Simbol Derajat (°)
  lcd.print("C ");
  if (rhInt >= 100) {
    lcd.print("RH100%");
  } else {
    lcd.print("RH:");
    if (rhInt < 10) lcd.print(" ");
    lcd.print(rhInt);
    lcd.print("%");
  }

  // Baris 2 (16 karakter) — gunakan "s" agar tidak mentok di 99 detik
  lcd.setCursor(0, 1);
  if (isMistingActive) {
    unsigned long durasiDetik = (millis() - mistStartTime) / 1000UL;
    String line = "POMPA ON: " + String(durasiDetik) + "s";
    while (line.length() < 16) line += " ";
    lcd.print(line.substring(0, 16));
  } else {
    unsigned long now = millis();
    if (lastMistStopTime > 0 && (now - lastMistStopTime < MIST_COOLDOWN)) {
      unsigned long sisaCD = (MIST_COOLDOWN - (now - lastMistStopTime)) / 1000;
      lcd.print("JEDA AMAN: ");
      if (sisaCD < 10) lcd.print(" ");
      lcd.print(sisaCD);
      lcd.print("d  ");
    } else {
      if (Blynk.connected()) {
        lcd.print(currentTemp >= tempHotLimit ? "ONLINE | PANAS  " : "ONLINE | SEJUK  ");
      } else {
        lcd.print(currentTemp >= tempHotLimit ? "OFFLINE| PANAS  " : "OFFLINE| SEJUK  ");
      }
    }
  }
}

// --- 9A. EVALUASI LOGIKA OTOMASI (BATAS SUHU ON/OFF & DURASI MAKS) ---
void applyAutoControl() {
  if (manualOverride || currentTemp <= 0.0) return;

  unsigned long now = millis();

  // 1. Pemicu Suhu Panas (>= tempHotLimit / V5)
  if (currentTemp >= tempHotLimit) {
    if (!isMistingActive) {
      if (lastMistStopTime == 0 || (now - lastMistStopTime >= MIST_COOLDOWN)) {
        startMisting("Otomasi: Suhu >= Batas ON (V5)");
      } else {
        unsigned long sisaCD = (MIST_COOLDOWN - (now - lastMistStopTime)) / 1000;
        Serial.print("[COOLDOWN] Menunggu jeda aman baglog: ");
        Serial.print(sisaCD); Serial.println(" detik lagi...");
      }
    }
  }

  // 2. Suhu Sudah Sejuk Kembali (<= tempCoolLimit / V6)
  if (isMistingActive && currentTemp <= tempCoolLimit) {
    stopMisting("Otomasi: Suhu <= Batas OFF (V6)");
  }

  // 3. Fail-Safe Batas Waktu Maksimal Semprot (V7)
  if (isMistingActive && (now - mistStartTime >= maxMistDuration)) {
    stopMisting("Fail-Safe: Maks Durasi Semprot Tercapai (V7)");
  }
}

// --- 9B. PEMBACAAN SENSOR & LOGIKA KONTROL IOT ---
void readSensorAndControl() {
  float t = dht.readTemperature();
  float h = dht.readHumidity();

  // Validasi data sensor DHT22 (Anti-NaN & Auto-Recovery)
  if (isnan(t) || isnan(h) || (t == 0.0 && h == 0.0)) {
    dhtFailCount++;
    Serial.print("[WARNING] Gagal membaca DHT22 (Percobaan ke-");
    Serial.print(dhtFailCount);
    Serial.println("). Cek getaran dinamo / kabel pin 4.");

    if (dhtFailCount >= 3) {
      Serial.println(">>> [AUTO-RECOVERY] Me-reset bus sensor DHT22 di GPIO 4...");
      pinMode(DHTPIN, OUTPUT);
      digitalWrite(DHTPIN, LOW);
      delay(100);
      pinMode(DHTPIN, INPUT_PULLUP);
      dht.begin();
      dhtFailCount = 0;
    }

    lcd.setCursor(0, 0); lcd.print("SENSOR ERROR!   ");
    lcd.setCursor(0, 1); lcd.print("CEK KABEL PIN 4 ");
    return;
  }

  dhtFailCount = 0;

  currentTemp = t;
  currentHumidity = h;

  Serial.print("[DHT22] Suhu: "); Serial.print(currentTemp, 1);
  Serial.print(" C | RH: "); Serial.print(currentHumidity, 1);
  Serial.print(" % | Mode: "); Serial.print(manualOverride ? "MANUAL" : "AUTO");
  Serial.print(" | V5(ON): "); Serial.print(tempHotLimit, 1);
  Serial.print(" | V6(OFF): "); Serial.print(tempCoolLimit, 1);
  Serial.print(" | V7(Dur): "); Serial.print(maxMistDuration / 1000UL); Serial.print("s");
  Serial.print(" | Pompa: ");
  if (isMistingActive) {
    unsigned long jalan = (millis() - mistStartTime) / 1000UL;
    Serial.print("ON ("); Serial.print(jalan); Serial.println("s)");
  } else {
    Serial.println("OFF");
  }

  applyAutoControl();

  // Kirim data ke Aplikasi Blynk (Telemetri Real-time)
  if (Blynk.connected()) {
    Blynk.virtualWrite(V1, currentTemp);             // Gauge Suhu
    Blynk.virtualWrite(V2, currentHumidity);         // Gauge Kelembaban
    Blynk.virtualWrite(V3, manualOverride ? 1 : 0);  // Mode Kerja (0=Auto, 1=Manual)
    Blynk.virtualWrite(V4, isMistingActive ? 1 : 0); // Misting Control (0=OFF, 1=ON)
  }

  updateLCD();
}

// --- 10A. KONTROL MODE KERJA (PIN V3: 0 = AUTO, 1 = MANUAL) ---
BLYNK_WRITE(V3) {
  int modeVal = param.asInt();
  if (modeVal == 1) {
    manualOverride = true;
    Serial.println("[BLYNK V3] Mode Kerja -> MANUAL");
  } else {
    manualOverride = false;
    lastMistStopTime = 0; // Reset sisa cooldown agar AUTO langsung merespons suhu saat ini
    Serial.println("[BLYNK V3] Mode Kerja -> AUTO");
    if (isMistingActive && currentTemp < tempHotLimit) {
      stopMisting("Pindah ke Mode AUTO & Suhu di bawah Batas ON");
      lastMistStopTime = 0;
    } else {
      applyAutoControl();
    }
    updateLCD();
  }
}

// --- 10B. KONTROL SAKELAR POMPA DARI SMARTPHONE (PIN V4: 0 = OFF, 1 = ON) ---
BLYNK_WRITE(V4) {
  int tombolNilai = param.asInt();
  if (tombolNilai == 1) {
    manualOverride = true;
    startMisting("Manual Switch ON dari HP/Blynk");
    if (Blynk.connected()) {
      Blynk.virtualWrite(V3, 1); // Pastikan Mode Kerja ikut Manual
    }
    updateLCD();
  } else {
    // Saat Web/HP menekan Auto, Web/HP mengirim V3=0 lalu V4=0.
    // Abaikan V4=0 saat mode AUTO agar tidak mematikan pompa & memicu cooldown 30 detik.
    if (!manualOverride) {
      Serial.println("[BLYNK V4=0] Diabaikan karena sedang Mode AUTO.");
      return;
    }
    stopMisting("Manual Switch OFF dari HP/Blynk");
    updateLCD();
  }
}

// --- 10C. PENGATURAN BATAS SUHU & DURASI DARI HP (V5, V6, V7) ---
BLYNK_WRITE(V5) {
  float val = param.asFloat();
  if (val >= 20.0 && val <= 35.0 && val > tempCoolLimit) {
    tempHotLimit = val;
    prefs.putFloat("suhuOn", tempHotLimit);
    Serial.print("[BLYNK V5] Batas Suhu ON -> "); Serial.print(tempHotLimit, 1); Serial.println(" C");
    applyAutoControl();
  } else {
    Serial.print("[WARNING V5] Nilai ditolak: "); Serial.print(val, 1);
    Serial.print(" C (harus 20-35 & > V6="); Serial.print(tempCoolLimit, 1); Serial.println(" C)");
  }
}

BLYNK_WRITE(V6) {
  float val = param.asFloat();
  if (val >= 18.0 && val <= 34.0 && val < tempHotLimit) {
    tempCoolLimit = val;
    prefs.putFloat("suhuOff", tempCoolLimit);
    Serial.print("[BLYNK V6] Batas Suhu OFF -> "); Serial.print(tempCoolLimit, 1); Serial.println(" C");
    applyAutoControl();
  } else {
    Serial.print("[WARNING V6] Nilai ditolak: "); Serial.print(val, 1);
    Serial.print(" C (harus 18-34 & < V5="); Serial.print(tempHotLimit, 1); Serial.println(" C)");
  }
}

BLYNK_WRITE(V7) {
  int durSec = param.asInt();
  if (durSec >= 5 && durSec <= 3600) {
    maxMistDuration = (unsigned long)durSec * 1000UL;
    prefs.putULong("maksDur", (unsigned long)durSec);
    Serial.print("[BLYNK V7] Maks Durasi Semprot -> "); Serial.print(durSec); Serial.println(" detik");
    applyAutoControl();
  } else {
    Serial.print("[WARNING V7] Nilai ditolak: "); Serial.print(durSec);
    Serial.println(" dtk (harus 5-3600 dtk)");
  }
}

// Sinkronisasi mode & batas suhu saat ESP32 terhubung (JANGAN sync V4 agar tidak menimpa Mode AUTO jadi MANUAL)
BLYNK_CONNECTED() {
  Blynk.syncVirtual(V3, V5, V6, V7);
  Blynk.virtualWrite(V1, currentTemp);
  Blynk.virtualWrite(V2, currentHumidity);
  Blynk.virtualWrite(V4, isMistingActive ? 1 : 0);
  Serial.println("[BLYNK] Sinkronisasi V3, V5-V7 selesai (V4 dikirim dari status aktual ESP32).");
}

// --- 10D. AMBIL INTERVAL KIRIM DB DARI HOSTING (1/2/5 MENIT DARI MENU AKUN) ---
void syncIntervalFromHosting() {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClient client;
  HTTPClient http;
  http.setTimeout(3000);
  http.begin(client, intervalUrl);
  int code = http.GET();
  if (code == 200) {
    String body = http.getString();
    int idx = body.indexOf("\"interval_kirim_dtk\":");
    if (idx >= 0) {
      int start = idx + 21;
      while (start < (int)body.length() && (body[start] == ' ' || body[start] == ':')) start++;
      int val = body.substring(start).toInt();
      if (val >= 10 && val <= 3600) {
        unsigned long nextMs = (unsigned long)val * 1000UL;
        if (nextMs != dbSendIntervalMs) {
          dbSendIntervalMs = nextMs;
          prefs.putULong("dbIntSec", (unsigned long)val);
          Serial.print("[CONFIG] Interval kirim DB diperbarui -> ");
          Serial.print(val); Serial.println(" detik");
        }
      }
    }
  }
  http.end();
}

// --- 10E. KIRIM DATA SUHU & KELEMBABAN KE DATABASE HOSTING (INTERVAL DINAMIS) ---
void sendDataToHosting() {
  if (WiFi.status() != WL_CONNECTED || currentTemp <= 0) return;

  WiFiClient client;
  HTTPClient http;
  http.begin(client, hostingUrl);
  http.addHeader("Content-Type", "application/x-www-form-urlencoded");

  String postData = "api_key=" + String(hostingApiKey) +
                    "&device_uid=KMB-06" +
                    "&blynk_token=" + String(BLYNK_AUTH_TOKEN) +
                    "&suhu=" + String(currentTemp, 2) +
                    "&kelembaban=" + String(currentHumidity, 2) +
                    "&status_pompa=" + String(isMistingActive ? "MENYEMPROT (220V)" : "STANDBY (OFF)");

  int code = http.POST(postData);
  Serial.print("[HOSTING DB] HTTP Code: ");
  Serial.print(code);
  if (code > 0) {
    Serial.print(" | Respon: ");
    Serial.println(http.getString());
  } else {
    Serial.println();
  }
  http.end();
}

// --- 11. SETUP AWAL ---
void setup() {
  // Nonaktifkan detektor Brownout ESP32 agar tidak restart mendadak saat pompa 220V aktif
  WRITE_PERI_REG(RTC_CNTL_BROWN_OUT_REG, 0);

  Serial.begin(115200);
  delay(500);

  Serial.println("\n========================================================");
  Serial.println("  SMART KUMBUNG JAMUR TIRAM — SISTEM IOT BLYNK CLOUD    ");
  Serial.println("  ESP32 DevKit V1 + Modul DHT22 (3 Pin) + Relay 10A     ");
  Serial.println("========================================================");

  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, RELAY_OFF);

  // Muat batas suhu & durasi tersimpan dari memori flash ESP32
  prefs.begin("kumbung", false);
  tempHotLimit = prefs.getFloat("suhuOn", 28.0);
  tempCoolLimit = prefs.getFloat("suhuOff", 26.0);
  maxMistDuration = prefs.getULong("maksDur", 60) * 1000UL;
  if (tempHotLimit <= tempCoolLimit || tempHotLimit < 20.0 || tempHotLimit > 35.0 || tempCoolLimit < 18.0 || tempCoolLimit > 34.0) {
    tempHotLimit = 28.0;
    tempCoolLimit = 26.0;
    prefs.putFloat("suhuOn", tempHotLimit);
    prefs.putFloat("suhuOff", tempCoolLimit);
  }
  if (maxMistDuration < 5000UL || maxMistDuration > 3600000UL) {
    maxMistDuration = 60000UL;
    prefs.putULong("maksDur", 60);
  }
  unsigned long savedDbSec = prefs.getULong("dbIntSec", 60);
  if (savedDbSec < 10 || savedDbSec > 3600) savedDbSec = 60;
  dbSendIntervalMs = savedDbSec * 1000UL;
  Serial.print("[CONFIG] V5(ON)="); Serial.print(tempHotLimit, 1);
  Serial.print(" C | V6(OFF)="); Serial.print(tempCoolLimit, 1);
  Serial.print(" C | V7(Dur)="); Serial.print(maxMistDuration / 1000UL);
  Serial.print("s | Interval DB="); Serial.print(savedDbSec); Serial.println("s");

  Wire.begin(21, 22); // SDA = GPIO 21, SCL = GPIO 22
  lcd.init();
  lcd.backlight();
  lcd.createChar(0, fanChar);
  lcd.createChar(1, dropletChar);

  lcd.setCursor(0, 0); lcd.print(" KUMBUNG JAMUR  ");
  lcd.setCursor(0, 1); lcd.print("MEMULAI SISTEM..");

  // Inisialisasi Modul Sensor DHT22 3-Pin dengan Internal Pull-Up Stabil
  pinMode(DHTPIN, INPUT_PULLUP);
  dht.begin();
  delay(2000); // Waktu jeda 2 detik agar sensor stabil membaca suhu awal

  // Sambungkan ke WiFi & Blynk
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, pass);

  // Siapkan konfigurasi Blynk sebelum cek WiFi agar tetap bisa konek meski WiFi menyusul
  Blynk.config(BLYNK_AUTH_TOKEN);

  int wifiTimeout = 0;
  while (WiFi.status() != WL_CONNECTED && wifiTimeout < 25) {
    delay(400);
    Serial.print(".");
    wifiTimeout++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WIFI TERKONEKSI] IP: " + WiFi.localIP().toString());
    lcd.setCursor(0, 1); lcd.print("WIFI TERHUBUNG! ");
    if (!Blynk.connect(8000)) {
      Serial.println("[BLYNK] Belum tersambung saat setup, akan coba ulang otomatis...");
    }
  } else {
    Serial.println("\n[OFFLINE] WiFi belum terhubung saat setup. Tetap mencoba di background.");
    lcd.setCursor(0, 1); lcd.print("MODE OFFLINE    ");
  }

  delay(1000);
  syncIntervalFromHosting();
  readSensorAndControl();
  sendDataToHosting();
  lastDbSendTime = millis();
  timer.setInterval(2500L, readSensorAndControl);
}

// --- 12. LOOP UTAMA ---
void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    Blynk.run(); // Wajib dipanggil terus agar otomatis reconnect jika koneksi Blynk terputus
  }
  timer.run();

  if (millis() - lastDbSendTime >= dbSendIntervalMs) {
    lastDbSendTime = millis();
    syncIntervalFromHosting();
    sendDataToHosting();
  }

  if (isMistingActive && (millis() - lastLcdSecondUpdate >= 500)) {
    lastLcdSecondUpdate = millis();
    updateLCD();
  }
}
