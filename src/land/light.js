// The light of each hour, from the app's own palette and deepened, so pale words can be read on it at any time.
const day = { root: "#33491D", tip: "#8FA64E", leaf: "#5F7F35", ridge: "#2F4C46" };
export const HOURS = [
  { at: 0, ...day, zen: "#081120", mid: "#142840", hor: "#35505F", sun: "#C9D6E2", amb: "#40566B", ridge: "#101E27", root: "#24391F", tip: "#6F8A4E", sunUp: 0, cloud: 0.25, mist: 0.9, stars: 1, expo: 1, rays: 0.4, sat: 0.95 },
  { at: 4.6, ...day, zen: "#0C1A2F", mid: "#21405B", hor: "#5C7680", sun: "#E6B79A", amb: "#4C6377", ridge: "#152733", root: "#263B20", tip: "#748E50", sunUp: 0, cloud: 0.35, mist: 1.1, stars: 0.75, expo: 1, rays: 0.4, sat: 1 },
  { at: 5.7, ...day, zen: "#1B3654", mid: "#6D7690", hor: "#E3A98A", sun: "#FFA673", amb: "#77798A", ridge: "#2A3D4C", sunUp: 0.75, cloud: 0.55, mist: 1.35, stars: 0.16, expo: 0.96, rays: 0.8, sat: 1.05 },
  { at: 6.7, ...day, zen: "#2A5674", mid: "#A48F92", hor: "#F6BE86", sun: "#FFB26C", amb: "#8E8B8E", ridge: "#35504F", sunUp: 1, cloud: 0.5, mist: 1.3, stars: 0, expo: 0.95, rays: 1, sat: 1.08 },
  { at: 8, ...day, zen: "#28637F", mid: "#7FA9AF", hor: "#EBD3A8", sun: "#FFD69A", amb: "#8FA3A6", sunUp: 1, cloud: 0.45, mist: 0.85, stars: 0, expo: 0.92, rays: 0.8, sat: 1.06 },
  { at: 10, ...day, zen: "#235F82", mid: "#6BA9C0", hor: "#D9E4CE", sun: "#FFEBC4", amb: "#8DA9B2", sunUp: 0.95, cloud: 0.42, mist: 0.6, stars: 0, expo: 1.02, rays: 0.5, sat: 1.06 },
  { at: 13, ...day, zen: "#1F5C84", mid: "#62A6C4", hor: "#D3E3D4", sun: "#FFF1D2", amb: "#8CAAB8", sunUp: 0.95, cloud: 0.42, mist: 0.5, stars: 0, expo: 1.04, rays: 0.4, sat: 1.06 },
  { at: 15.5, ...day, zen: "#2A6080", mid: "#7DA3AA", hor: "#E3D2A4", sun: "#FFDFA0", amb: "#8FA2A4", sunUp: 1, cloud: 0.42, mist: 0.66, stars: 0, expo: 1, rays: 0.7, sat: 1.08 },
  { at: 17, ...day, zen: "#27597A", mid: "#A79A8B", hor: "#F9C07C", sun: "#FFAE62", amb: "#8490A0", ridge: "#3C4A4C", tip: "#9FA44C", sunUp: 0.95, cloud: 0.5, mist: 0.95, stars: 0, expo: 0.94, rays: 1, sat: 1.1 },
  { at: 17.9, ...day, zen: "#223C62", mid: "#7D7594", hor: "#EFA880", sun: "#FF9A68", amb: "#6F7996", ridge: "#2E3448", tip: "#8E9A52", sunUp: 0.9, cloud: 0.5, mist: 1, stars: 0.1, expo: 0.98, rays: 0.8, sat: 1 },
  { at: 18.9, ...day, zen: "#111F38", mid: "#3D4A6C", hor: "#8E6F80", sun: "#D98A70", amb: "#55627B", ridge: "#1C2636", root: "#263A20", tip: "#758C50", sunUp: 0.1, cloud: 0.4, mist: 1, stars: 0.6, expo: 1, rays: 0.4, sat: 1 },
  { at: 20.5, ...day, zen: "#0A1526", mid: "#18304A", hor: "#3E5A69", sun: "#C9D6E2", amb: "#435A70", ridge: "#12212B", root: "#24391F", tip: "#6F8A4E", sunUp: 0, cloud: 0.25, mist: 0.9, stars: 1, expo: 1, rays: 0.4, sat: 0.95 },
];
// Nine feelings, nine weathers. Each starts from mid-morning.
export const MOODS = {
  happy: { zen: "#3E7C93", mid: "#BFA969", hor: "#FFDB8C", sun: "#FFD27A", amb: "#A39A84", root: "#5E5A1E", tip: "#CDBB55", leaf: "#7F8A34", ridge: "#6E7048", cloud: 0.3, mist: 1, rays: 1.1, sat: 1.12 },
  peaceful: { calm: 0.7, cloud: 0.35 },
  hopeful: { zen: "#1D679B", mid: "#5FA9CC", hor: "#D9EFD9", sun: "#FFF2CC", root: "#2C5A1A", tip: "#8FC653", leaf: "#649A36", ridge: "#2E6153", cloud: 0.5, mist: 0.7, rays: 0.9, sat: 1.16 },
  grateful: { zen: "#4F7A92", mid: "#C79B62", hor: "#FBCB86", sun: "#FFC069", amb: "#A2917D", root: "#63491C", tip: "#D09A47", leaf: "#B07A2E", ridge: "#7B5E41", cloud: 0.4, mist: 1.05, rays: 1, sat: 1.1 },
  seeking: { zen: "#134F83", mid: "#4B92C0", hor: "#C5DDE6", sun: "#FFF6E0", root: "#31502A", tip: "#87A95A", ridge: "#24475C", cloud: 0.12, mist: 0.35, rays: 0.4, sat: 1.1, calm: 0.6 },
  anxious: { zen: "#53707F", mid: "#8BA0A6", hor: "#C3CDC9", sun: "#F4E6CE", amb: "#93A3A8", root: "#3A4B38", tip: "#84957A", leaf: "#667A5C", ridge: "#4A6163", sunUp: 0.32, cloud: 0.85, mist: 3.6, rays: 0.5, sat: 0.72, calm: 0.8 },
  overwhelmed: { zen: "#1F5E6F", mid: "#5B9DA0", hor: "#BFDCD0", sun: "#EAF3DC", amb: "#86A9A8", root: "#214A3A", tip: "#6FA283", leaf: "#4C8264", ridge: "#285652", sunUp: 0.6, cloud: 0.35, mist: 1.5, rays: 0.5, sat: 0.98, calm: 1 },
  confused: { zen: "#626B86", mid: "#969CAA", hor: "#CFC9C0", sun: "#F6E8CF", amb: "#9A9CA6", root: "#454D3A", tip: "#8D9576", leaf: "#6F7A5A", ridge: "#5D6370", sunUp: 0.55, cloud: 1, mist: 2.5, rays: 1.2, sat: 0.78, calm: 0.6 },
  grieving: { zen: "#3C3D62", mid: "#7D739A", hor: "#CFAFB6", sun: "#F0C6BC", amb: "#85819C", root: "#37423A", tip: "#7D8370", leaf: "#6A7358", ridge: "#474561", sunUp: 0.5, cloud: 0.6, mist: 1.7, rays: 0.6, sat: 0.92, calm: 0.9 },
};
