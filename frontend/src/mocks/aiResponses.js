/**
 * MOCK DATA – prepared answers for the SIMULATED assistant (keyword matched, not an AI model).
 * Tubewell questions are answered from the stored tubewell records instead (see
 * services/mock/aiAssistant.mock.js) – prices and availability are never invented.
 */
export const aiTopics = [
  {
    id: 'wheat-irrigation',
    keywords: ['wheat', 'irrigate', 'irrigation', 'crown root', 'when to water'],
    answer:
      'Wheat generally needs water at its key growth stages. The crown-root initiation stage (about 20–25 days after sowing) matters most; tillering, booting, flowering and grain filling are also critical. Base the timing on soil moisture and the weather – if rain is forecast you can often skip one irrigation. Use AquaCrop Insights for a field-specific estimate.',
    followUps: ['Should I irrigate before rain?', 'Find the cheapest tubewell near me'],
  },
  {
    id: 'yellow-leaves',
    keywords: ['yellow', 'yellowing', 'leaves', 'pale'],
    answer:
      'Yellow leaves can come from nitrogen deficiency (older leaves first), waterlogging, zinc/iron deficiency (yellow between veins on young leaves) or pests such as whitefly and jassid. Check the leaves (both sides) and the soil moisture before treating, and confirm with your local agriculture extension office.',
    followUps: ['How can I improve soil fertility?'],
  },
  {
    id: 'soil-fertility',
    keywords: ['soil', 'fertility', 'manure', 'organic'],
    answer:
      'Add well-rotted farmyard manure or compost, grow a green-manure crop, rotate cereals with legumes such as gram or berseem, avoid burning residue, and apply fertilizer according to a soil test.',
    followUps: ['Which fertilizer should I use for wheat?'],
  },
  {
    id: 'rain',
    keywords: ['rain', 'rainfall', 'storm', 'flood'],
    answer:
      'Before heavy rain: clear field drains, postpone irrigation and fertilizer or spray applications, cover harvested produce and keep livestock on raised ground. After rain, check for waterlogging and disease.',
    followUps: ['What is the weather this week?'],
  },
  {
    id: 'sharing',
    keywords: ['share', 'sharing', 'session', 'fairturn', 'faircost', 'split'],
    answer:
      'In Water Sharing you can create or join a session at a tubewell. FairTurn suggests the turn order and hours for each participant, and FairCost splits the bill in proportion to recorded hours: your share = (your hours ÷ total hours) × total cost.',
    followUps: ['Show open sharing sessions'],
  },
  {
    id: 'greeting',
    keywords: ['hello', 'hi', 'salam', 'assalam', 'help'],
    answer:
      'Wa alaikum assalam! I am the PaaniPact assistant (a simulated prototype). Ask me to find tubewells – e.g. "cheapest tubewell near me" or "solar tubewell available" – or ask about irrigation, crop problems and water sharing.',
    followUps: ['Find the cheapest tubewell near me', 'Which tubewells are available now?'],
  },
];

export const aiFallback =
  'I am a simulated assistant with a limited set of prepared answers. Try asking me to find tubewells (cheapest, nearest, solar, available) or about irrigation, yellow leaves, soil fertility, rain or water sharing.';
