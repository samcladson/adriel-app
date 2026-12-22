// The app's drawing code is shared with its React Native screens. The site only needs the
// drawings, so everything native it imports is answered with nothing.
const none = () => null;
const any = new Proxy(function () {}, { get: (_, k) => (k === "get" ? () => 1 : k === "OS" ? "web" : any), apply: () => any, construct: () => any });
export const PixelRatio = { get: () => 1, roundToNearestPixel: (n) => n };
export const Dimensions = { get: () => ({ width: 390, height: 844 }) };
export const Platform = { OS: "web", select: (o) => o.web ?? o.default };
export const StyleSheet = { absoluteFill: {}, create: (x) => x };
export const Animated = any, Easing = any, AppState = any, AccessibilityInfo = any, InteractionManager = any, Image = none, View = none, Text = none;
export const LinearGradient = none, SvgXml = none, File = any, Directory = any, Paths = any;
export const memo = (x) => x, forwardRef = (x) => x, createContext = () => any, createElement = none;
export const useMemo = none, useRef = none, useEffect = none, useState = none, useCallback = none, useId = none, useLayoutEffect = none, useContext = none, useSyncExternalStore = none;
export default any;
export const create = () => any, captureRef = none, NavigationContext = any, G = none, Circle = none, Path = none, Svg = none, Rect = none;
