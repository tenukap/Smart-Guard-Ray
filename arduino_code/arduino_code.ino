#define BLYNK_TEMPLATE_ID "TMPL63dwQzYE8"
#define BLYNK_TEMPLATE_NAME "Smart Guard Ray System"
#define BLYNK_AUTH_TOKEN "dfPDkgzg9rCraR1uZbDOiDYIu4zBYqT-"

#define BLYNK_PRINT Serial

#include <ESP8266WiFi.h>
#include <BlynkSimpleEsp8266.h>

// ---- Wi-Fi credentials ----
char ssid[] = "M022-LTE-874C";
char pass[] = "30025635";

// ---- Hardware pin mappings (NodeMCU ESP8266) ----
#define PIR_PIN   D5     // PIR motion sensor
#define LDR_PIN   D1     // Digital output from LDR module
#define LED_PIN   D7
#define BUZZER_PIN D2

// ---- Virtual pins (Blynk) ----
#define V_PIN_INTRUSION 0
#define V_PIN_PIR       1   // V1 → PIR motion state (0 / 1)
#define V_PIN_LASER     2
#define V_PIN_ARM       3

bool systemArmed = true;

// ---- State variables ----
bool alarmActive = false;
unsigned long lastEventTime = 0;
const unsigned long EVENT_INTERVAL = 1000;

BlynkTimer timer;

BLYNK_WRITE(V_PIN_ARM) {
  systemArmed = param.asInt();
  if (!systemArmed) {
    alarmActive = false;
    digitalWrite(LED_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);
  }
}

void measureAndCheck() {

  // ---- MOTION DETECTING (PIR) PART ----
  bool motionDetected = digitalRead(PIR_PIN);

  // ---- LDR digital reading ----
  bool laserBroken = (digitalRead(LDR_PIN) == HIGH);

  // ---- Send values to Blynk ----
  Blynk.virtualWrite(V_PIN_PIR, motionDetected);
  Blynk.virtualWrite(V_PIN_LASER, laserBroken ? 0 : 1);

  bool intrusion = motionDetected || laserBroken;

  if (!systemArmed) return;

  if (intrusion && !alarmActive) {
    alarmActive = true;
    Blynk.virtualWrite(V_PIN_INTRUSION, 1);

    if (millis() - lastEventTime > EVENT_INTERVAL) {
      Blynk.logEvent("intrusion_detected", "Intrusion detected!");
      lastEventTime = millis();
    }
  }

  if (!intrusion && alarmActive) {
    alarmActive = false;
    Blynk.virtualWrite(V_PIN_INTRUSION, 0);
  }

  // ---- Alarm outputs ----
  if (alarmActive) {
    digitalWrite(LED_PIN, HIGH);
    digitalWrite(BUZZER_PIN, HIGH);
    delay(100);
    digitalWrite(BUZZER_PIN, LOW);
  } else {
    digitalWrite(LED_PIN, LOW);
    digitalWrite(BUZZER_PIN, LOW);
  }

  // ---- Debug ----
  Serial.print("PIR Motion: ");
  Serial.print(motionDetected);
  Serial.print(" | Laser broken: ");
  Serial.println(laserBroken);
}

void setup() {
  Serial.begin(115200);

  pinMode(PIR_PIN, INPUT);
  pinMode(LDR_PIN, INPUT);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);

  Blynk.begin(BLYNK_AUTH_TOKEN, ssid, pass);

  timer.setInterval(1000L, measureAndCheck);
}

void loop() {
  Blynk.run();
  timer.run();
}