# InclusiveLearn – Sign • Learn • Connect 🤟

### AI-Powered Indian Sign Language Learning & Communication Platform

🌐 **Live Website:** [Explore InclusiveLearn](https://inclusivelearn-smart-glove-3d.ai.studio)

InclusiveLearn is an assistive technology project designed to make communication more accessible through Indian Sign Language (ISL). It combines an interactive learning platform with a 3D Smart Glove simulation to demonstrate how hand gestures can be interpreted and converted into meaningful voice output.

Our goal is to bridge communication gaps through technology, interactive learning and accessible design.

---

## 🌟 Project Overview

Communication is an essential part of everyday life, but individuals who communicate through sign language may face difficulties interacting with people who are unfamiliar with it.

**InclusiveLearn** aims to address this challenge through a technology-assisted approach that combines sign language learning, gesture recognition and voice-based communication.

The platform demonstrates a Smart Glove system that uses simulated flex sensor readings, an ESP32 processing pipeline and gesture recognition to identify hand gestures and generate corresponding voice output.

---

## ✨ Key Features

### 1. Interactive 3D Smart Glove Simulation
- Interactive 3D hand model with five movable fingers.
- Multiple viewing angles, including 3/4 Studio, Back, Palm Side and Wrist ESP32.
- Hardware component identification through interactive labels.
- Real-time finger movement simulation.
- Manual finger controls and hand pose demonstrations.

### 2. Flex Sensor Visualization
- Five simulated flex sensor readings corresponding to the five fingers.
- Individual sensor telemetry and ADC values.
- Visual representation of finger bending.
- Sensor readings displayed through the dashboard.

### 3. ESP32 Processing Simulation
- ESP32-WROOM-32 microcontroller representation.
- Visualization of sensor data flow.
- Demonstration of how sensor readings are processed for gesture recognition.
- Simulated hardware connection and processing status.

### 4. Gesture Recognition
- Gesture recognition interface.
- Gesture profile configuration.
- Adjustable matching threshold.
- Recognition of supported hand gestures.
- Unknown gesture handling when a suitable match is not found.

### 5. Voice Output
- Converts recognized gestures into corresponding text and speech.
- Browser-based speech output.
- Speak, Replay and Stop controls.
- Simulated communication output.

### 6. Indian Sign Language Learning
- Reference-based ISL gesture demonstrations.
- Interactive gesture cards.
- Handshape and movement explanations.
- Learning resources for commonly used signs.

---

## 🧤 Smart Glove – Hardware Components

The proposed Smart Glove prototype includes:

| Component | Purpose |
|---|---|
| ESP32-WROOM-32 | Microcontroller and processing unit |
| Flex Sensors (5) | Detect finger bending |
| Connecting Wires | Establish electrical connections |
| Li-Po Battery | Power supply |
| Speaker | Voice output |

### Working Principle

1. **Gesture Input:** The user performs a hand gesture.
2. **Sensor Reading:** Flex sensors detect the bending of individual fingers.
3. **Data Processing:** The ESP32 receives and processes the sensor readings.
4. **Gesture Recognition:** The processed values are compared with stored gesture profiles.
5. **Voice Output:** The corresponding recognized word is converted into speech.

*Note: The current website demonstrates this workflow through simulated sensor readings and software-based hardware visualization. Physical hardware integration and real-world gesture validation are future implementation stages.*

---

## 🔄 System Workflow

```text
     Hand Gesture
          |
          v
     Flex Sensors
          |
          v
    Sensor Readings
          |
          v
         ESP32
          |
          v
     Data Processing
          |
          v
   Gesture Recognition
          |
      +---+---+
      |       |
   Matched  Unknown
      |       |
      v       v
  Recognized Unknown
     Word    Gesture
      |
      v
   Voice Output
```

---

## 🛠️ Technologies & Tools

- **Frontend:** Web Technologies
- **3D Visualization:** Interactive 3D Smart Glove Simulation
- **AI Development:** Google AI Studio
- **Hardware Platform:** ESP32-WROOM-32
- **Sensors:** Flex Sensors
- **Speech Output:** Browser Web Speech API
- **Gesture Processing:** Sensor-value-based gesture matching

---

## 🎯 Project Objectives

- Promote accessible communication through technology.
- Demonstrate a smart glove-based gesture recognition system.
- Provide an interactive platform for learning Indian Sign Language.
- Explore the integration of sensors and microcontrollers.
- Convert recognized gestures into understandable voice output.
- Encourage inclusive and technology-driven learning.

---

## 🚀 Future Enhancements

- Physical integration of ESP32 and flex sensors.
- Real-time sensor acquisition from the physical glove.
- Improved gesture recognition accuracy.
- Expansion of the Indian Sign Language gesture dataset.
- Support for more gestures and everyday communication.
- Enhanced real-world testing and validation.
- Improved accessibility and multilingual voice output.

---

## 👩‍💻 Team Members

**Project: InclusiveLearn**

- Brahmishree B S
- B Anmitha
- Aishwarya Biradar
- Arundathi

**Project Guide:** Mrs. Shyla N.  
Associate Professor

**Institution:** RNS Institute of Technology (RNSIT), Bengaluru.

---

## ❤️ Our Vision

We believe communication should have no barriers.

Through InclusiveLearn, we aim to combine assistive technology, sign language education and innovation to create a more inclusive environment where everyone can communicate, learn and connect.

---

## 🌐 Explore Our Project

**Experience InclusiveLearn here:**

### [🤟 Launch InclusiveLearn – Sign • Learn • Connect](https://inclusivelearn-smart-glove-3d.ai.studio)

---

*Made with ❤️ by Team InclusiveLearn*  
**RNS Institute of Technology (RNSIT), Bengaluru**

SIGN • LEARN • CONNECT 🤟
