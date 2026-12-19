/*
 * KODE TES SEDERHANA SENSOR DHT11 UNTUK ESP32 (ARDUINO IDE)
 * - Buka Serial Monitor pada baud rate 115200
 * - Sambungkan kabel DHT11:
 *   + (VCC) -> 3V3 (atau VIN jika butuh 5V)
 *   - (GND) -> GND
 *   OUT/DAT -> D4 (GPIO 4)
 */

#include <DHT.h>

#define DHTPIN  4       // Pin data di GPIO 4 (bisa diganti 27 jika tes pin D27)
#define DHTTYPE DHT11   // Tipe sensor DHT11

DHT dht(DHTPIN, DHTTYPE);

void setup() {
  Serial.begin(115200);
  delay(1000);

  pinMode(DHTPIN, INPUT_PULLUP);
  dht.begin();

  Serial.println();
  Serial.println("========================================");
  Serial.println("  TES SENSOR DHT11 - ESP32 (GPIO 4)     ");
  Serial.println("========================================");
}

void loop() {
  delay(2500);

  float t = dht.readTemperature();
  float h = dht.readHumidity();

  if (isnan(t) || isnan(h)) {
    Serial.println("[ERROR] Gagal membaca DHT11 (NaN) -> Cek kabel +, -, OUT atau coba pin 27");
  } else {
    Serial.print("[OK] Suhu: ");
    Serial.print(t, 1);
    Serial.print(" C | Kelembaban: ");
    Serial.print(h, 1);
    Serial.println(" %");
  }
}
