import type { GestureId, IslGestureSpec } from '../types/glove';

export const ISLRTC_PORTAL_URL = 'https://divyangjan.depwd.gov.in/islrtc/';
export const ISLRTC_YOUTUBE_URL = 'https://www.youtube.com/@ISLRTC';
export const RKMVERI_ISL_PORTAL_URL = 'https://indiansignlanguage.org/';

export const ISL_GESTURE_SPECS: IslGestureSpec[] = [
  {
    id: 'hello',
    label: 'Hello',
    verificationStatus: 'verified',
    verificationLabel: 'ISLRTC / ISL Dictionary Reference',
    requiresTwoHands: false,
    twoHandNote: null,
    handshapeSummary: 'Open flat hand with all five fingers extended smoothly.',
    palmOrientation: 'Palm facing outward / forward near temple height.',
    movementDescription:
      'Raise the open hand near the side of the forehead and perform a gentle outward greeting wave.',
    limitationNote:
      'Single-glove model shows the open handshape and lateral greeting wave; full-body facial expression and temple proximity are omitted.',
    referenceSourceName: 'ISLRTC Dictionary & Module 1.2 Greetings',
    referencePortalUrl: ISLRTC_PORTAL_URL,
    referenceVideoUrl: 'https://www.youtube.com/@ISLRTC/search?query=hello',
    bends: { thumb: 0.04, index: 0.02, middle: 0.02, ring: 0.03, pinky: 0.04 },
  },
  {
    id: 'thank-you',
    label: 'Thank You',
    verificationStatus: 'verified',
    verificationLabel: 'ISLRTC / ISL Dictionary Reference',
    requiresTwoHands: false,
    twoHandNote: null,
    handshapeSummary: 'Flat hand with fingers extended and thumb resting lightly inward.',
    palmOrientation: 'Starts facing inward near chin, sweeping outward to palm upward.',
    movementDescription:
      'Begin with fingertips near the chin/mouth area and move the hand forward and slightly downward in an appreciative arc.',
    limitationNote:
      'Demonstrates the outward chin-to-forward arc and flat handshape; head/face contact reference is not modeled.',
    referenceSourceName: 'ISLRTC Dictionary & RKMVERI ISL Portal',
    referencePortalUrl: ISLRTC_PORTAL_URL,
    referenceVideoUrl: 'https://www.youtube.com/@ISLRTC/search?query=thank%20you',
    bends: { thumb: 0.38, index: 0.22, middle: 0.24, ring: 0.26, pinky: 0.28 },
  },
  {
    id: 'yes',
    label: 'Yes',
    verificationStatus: 'verified',
    verificationLabel: 'ISLRTC / ISL Dictionary Reference',
    requiresTwoHands: false,
    twoHandNote: null,
    handshapeSummary: 'Closed fist with all fingers curled tightly and thumb folded across.',
    palmOrientation: 'Fist held upright at shoulder level facing forward/inward.',
    movementDescription:
      'Bend the closed fist downward and upward repeatedly at the wrist to mimic an affirmative head nod.',
    limitationNote:
      'Single-glove simulation shows the nodding fist motion; natural head nod non-manual cues are not included.',
    referenceSourceName: 'ISLRTC Everyday Vocabulary Reference',
    referencePortalUrl: ISLRTC_PORTAL_URL,
    referenceVideoUrl: 'https://www.youtube.com/@ISLRTC/search?query=yes',
    bends: { thumb: 0.80, index: 0.94, middle: 0.95, ring: 0.96, pinky: 0.94 },
  },
  {
    id: 'no',
    label: 'No',
    verificationStatus: 'approximate',
    verificationLabel: 'ISLRTC / ISL Dictionary Reference',
    requiresTwoHands: false,
    twoHandNote: null,
    handshapeSummary: 'Index and middle fingers extended while ring and little fingers remain curled.',
    palmOrientation: 'Palm oriented forward during horizontal negation sweep.',
    movementDescription:
      'Twist and sweep the hand horizontally side-to-side to represent negation. Regional ISL variants and headshake markers apply.',
    limitationNote:
      'ISL negation varies across regions and relies heavily on a headshake that a hand-only glove cannot capture.',
    referenceSourceName: 'ISLRTC Portal (Regional Negation Variants)',
    referencePortalUrl: ISLRTC_PORTAL_URL,
    referenceVideoUrl: 'https://www.youtube.com/@ISLRTC/search?query=no',
    bends: { thumb: 0.54, index: 0.10, middle: 0.12, ring: 0.90, pinky: 0.92 },
  },
  {
    id: 'water',
    label: 'Water',
    verificationStatus: 'approximate',
    verificationLabel: 'ISLRTC / ISL Dictionary Reference',
    requiresTwoHands: false,
    twoHandNote: null,
    handshapeSummary: 'Index, middle, and ring fingers extended; thumb and little finger flexed.',
    palmOrientation: 'Hand angled sideways toward the chin/lips.',
    movementDescription:
      'Tilt the three-finger handshape twice toward the lower lip/chin area in a drinking-reference tap.',
    limitationNote:
      'Some ISL regions use a curved drinking-cup handshape toward the mouth instead of a three-finger chin tap.',
    referenceSourceName: 'ISLRTC & RKMVERI ISL Dictionary',
    referencePortalUrl: ISLRTC_PORTAL_URL,
    referenceVideoUrl: 'https://www.youtube.com/@ISLRTC/search?query=water',
    bends: { thumb: 0.78, index: 0.08, middle: 0.08, ring: 0.10, pinky: 0.88 },
  },
  {
    id: 'food',
    label: 'Food',
    verificationStatus: 'verified',
    verificationLabel: 'ISLRTC / ISL Dictionary Reference',
    requiresTwoHands: false,
    twoHandNote: null,
    handshapeSummary: 'All five fingertips drawn together in a cupped eating cluster.',
    palmOrientation: 'Fingertips angled inward toward the mouth.',
    movementDescription:
      'Move the bunched fingertips smoothly toward the mouth in a repeated eating motion.',
    limitationNote:
      'Shows the standard general eating handshape and inward wrist arc; specific regional dish signs and mouth proximity are simplified.',
    referenceSourceName: 'ISLRTC Everyday Vocabulary Reference',
    referencePortalUrl: ISLRTC_PORTAL_URL,
    referenceVideoUrl: 'https://www.youtube.com/@ISLRTC/search?query=food',
    bends: { thumb: 0.64, index: 0.62, middle: 0.64, ring: 0.68, pinky: 0.72 },
  },
  {
    id: 'sorry',
    label: 'Sorry',
    verificationStatus: 'approximate',
    verificationLabel: 'ISLRTC / ISL Dictionary Reference',
    requiresTwoHands: true,
    twoHandNote:
      'Traditional ISL often pinches both earlobes (two hands + head contact) or uses a circular chest rub. Single glove demonstrates the chest-circle variant.',
    handshapeSummary: 'Center three fingers curled while thumb and little finger rest relaxed.',
    palmOrientation: 'Palm rotated inward facing the center of the chest.',
    movementDescription:
      'Move the curved hand in a smooth clockwise circular path over the chest area (simplified single-hand apology variant).',
    limitationNote:
      'Traditional ISL apology uses two hands pinching the earlobes; single glove shows the circular chest-rub variant without torso contact.',
    referenceSourceName: 'ISLRTC Polite Phrases & RKMVERI Portal',
    referencePortalUrl: ISLRTC_PORTAL_URL,
    referenceVideoUrl: 'https://www.youtube.com/@ISLRTC/search?query=sorry',
    bends: { thumb: 0.22, index: 0.90, middle: 0.92, ring: 0.90, pinky: 0.26 },
  },
  {
    id: 'please',
    label: 'Please',
    verificationStatus: 'verified',
    verificationLabel: 'ISLRTC / ISL Dictionary Reference',
    requiresTwoHands: false,
    twoHandNote: null,
    handshapeSummary: 'Gently cupped polite handshape with index and middle softly bent.',
    palmOrientation: 'Palm oriented inward toward the chest.',
    movementDescription:
      'Perform a smooth horizontal-circular polite rubbing motion near the chest area.',
    limitationNote:
      'Demonstrates the chest-facing circular courtesy sweep; torso contact and facial expression are outside a hand-only glove.',
    referenceSourceName: 'ISLRTC Module 1.3 Polite Phrases',
    referencePortalUrl: ISLRTC_PORTAL_URL,
    referenceVideoUrl: 'https://www.youtube.com/@ISLRTC/search?query=please',
    bends: { thumb: 0.10, index: 0.56, middle: 0.58, ring: 0.16, pinky: 0.18 },
  },
  {
    id: 'help',
    label: 'Help',
    verificationStatus: 'verified',
    verificationLabel: 'ISLRTC / ISL Dictionary Reference (Two-Handed Sign)',
    requiresTwoHands: true,
    twoHandNote:
      'Two-handed ISL sign: non-dominant flat palm supports the dominant fist from underneath while lifting upward. Translucent reference palm shows the second hand.',
    handshapeSummary: 'Dominant fist with thumb extended upward, resting above a supporting flat base palm.',
    palmOrientation: 'Dominant hand upright over a translucent palm-up supporting hand reference.',
    movementDescription:
      'Lift the dominant fist steadily upward above the supporting base palm to represent offering assistance.',
    limitationNote:
      'Two-handed ISL sign: the single smart glove models only the dominant lifting hand; the supporting second hand is shown as a translucent 3D reference.',
    referenceSourceName: 'ISLRTC Everyday Vocabulary Reference',
    referencePortalUrl: ISLRTC_PORTAL_URL,
    referenceVideoUrl: 'https://www.youtube.com/@ISLRTC/search?query=help',
    bends: { thumb: 0.04, index: 0.94, middle: 0.95, ring: 0.94, pinky: 0.95 },
  },
];

export const ISL_GESTURE_MAP: Record<GestureId, IslGestureSpec> = ISL_GESTURE_SPECS.reduce(
  (acc, spec) => {
    acc[spec.id] = spec;
    return acc;
  },
  {} as Record<GestureId, IslGestureSpec>,
);

export const FINAL_SIMULATION_DISCLAIMER =
  'This is a software-based smart glove simulation. Official ISL references are used for gesture learning wherever available. The 3D demonstrations are simplified representations and may not reproduce every aspect of the original signs. Flex sensor values and ESP32 processing are simulated. Physical hardware integration and real-world gesture validation are future development stages.';
