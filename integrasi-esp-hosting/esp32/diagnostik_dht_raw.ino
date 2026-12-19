/*
 * DIAGNOSTIK HARDWARE & SINYAL DHT (TANPA LIBRARY DHT.h)
 * Upload ke ESP32 lalu buka Serial Monitor (115200 baud).
 * Akan langsung terlihat apakah pin/kabel/tegangan/sensor merespon atau mati total.
 */

#define DHTPIN 4  // Ubah ke 27 jika kabel OUT ada di D27

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n=== DIAGNOSTIK RAW SINYAL DHT (TANPA LIBRARY) ===");
}

void loop() {
  delay(2500);

  // 1. Cek kondisi idle pin (harus HIGH = 1)
  pinMode(DHTPIN, INPUT_PULLUP);
  delay(10);
  int idleState = digitalRead(DHTPIN);
  Serial.print("[1] Idle Pin "); Serial.print(DHTPIN);
  Serial.print(": "); Serial.println(idleState == HIGH ? "HIGH (Normal)" : "LOW (Short/Tertarik GND!)");

  // 2. Kirim sinyal Start (Tarik LOW 18ms lalu lepaskan)
  pinMode(DHTPIN, OUTPUT);
  digitalWrite(DHTPIN, LOW);
  delay(18);
  pinMode(DHTPIN, INPUT_PULLUP);
  delayMicroseconds(40);

  // 3. Tunggu sensor menarik LOW (~80us)
  unsigned long tStart = micros();
  bool gotLow = false;
  while (micros() - tStart < 200) {
    if (digitalRead(DHTPIN) == LOW) {
      gotLow = true;
      break;
    }
  }

  if (!gotLow) {
    Serial.println("[2] Respon Sensor: TIDAK ADA RESPON (Sensor mati / kabel daya VCC-GND tidak masuk / pin rusak)");
    return;
  }

  // Tunggu sensor naik HIGH (~80us) lalu mulai kirim 40 bit
  unsigned long tWait = micros();
  while (digitalRead(DHTPIN) == LOW && micros() - tWait < 200);
  tWait = micros();
  while (digitalRead(DHTPIN) == HIGH && micros() - tWait < 200);

  uint8_t data[5] = {0, 0, 0, 0, 0};
  for (int i = 0; i < 40; i++) {
    tWait = micros();
    while (digitalRead(DHTPIN) == LOW && micros() - tWait < 120);
    unsigned long highStart = micros();
    while (digitalRead(DHTPIN) == HIGH && micros() - highStart < 120);
    unsigned long pulseLen = micros() - highStart;
    data[i / 8] <<= 1;
    if (pulseLen > 40) data[i / 8] |= 1;
  }

  uint8_t sum = (data[0] + data[1] + data[2] + data[3]) & 0xFF;
  Serial.print("[2] Respon Sensor: ADA! Raw bytes = ");
  for (int i = 0; i < 5; i++) {
    Serial.print(data[i]); Serial.print(" ");
  }
  Serial.print("| Checksum: ");
  if (sum == data[4] && (data[0] + data[2]) > 0) {
    Serial.println("VALID");
    Serial.print("    -> Jika DHT11: RH="); Serial.print(data[0]);
    Serial.print("% Suhu="); Serial.print(data[2]); Serial.println("C");
  } else {
    Serial.println("INVALID (Sinyal terganggu/noise)");
  }
}
