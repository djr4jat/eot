/* Shared by the room server and the game. Names are built ONLY from these lists, so no free text ever crosses the network.
   Every word was chosen to be friendly and safe; numbers that are known hate or sexual codes are left out. */
export const ADJ = ['Brave', 'Bright', 'Calm', 'Clever', 'Curious', 'Gentle', 'Happy', 'Keen', 'Kind', 'Lucky', 'Mighty', 'Patient', 'Quick', 'Quiet', 'Steady', 'Swift', 'Wise', 'Bold', 'Cheerful', 'Eager'];
export const CREATURE = ['Ammonite', 'Archaeopteryx', 'Brachiosaurus', 'Coelacanth', 'Dimetrodon', 'Dragonfly', 'Glyptodon', 'Ichthyosaur', 'Mammoth', 'Megalodon', 'Nautilus', 'Pteranodon', 'Sabretooth', 'Stegosaurus', 'Tiktaalik', 'Triceratops', 'Trilobite', 'Velociraptor', 'Woolly Rhino', 'Ginkgo'];
export const BAD_NUM = new Set([14, 18, 28, 69, 88]);
export const AVATARS = 8;
export const QUICK_N = 10;
export const PER_ERA = 20;
export const MAX_ONLINE = 100;
export const ERAS = 13;
export function makeName(a, c, n) {
  a = a | 0; c = c | 0; n = n | 0;
  if (a < 0 || a >= ADJ.length || c < 0 || c >= CREATURE.length || n < 1 || n > 99 || BAD_NUM.has(n)) return null;
  return ADJ[a] + ' ' + CREATURE[c] + ' ' + n;
}
/* room codes: consonants and digits only (no vowels), so a code can never spell a word */
export const CODE_CH = 'BCDFGHJKMNPQRSTVWXZ23456789';
export const CODE_RE = /^[BCDFGHJKMNPQRSTVWXZ2-9]{6}$/;
