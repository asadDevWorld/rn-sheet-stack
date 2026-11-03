import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export type SheetId = string;

/** A height the sheet can rest at: pixels, a percentage of the container, or 'auto' to fit content. */
export type SnapPoint = number | `${number}%` | 'auto';

export type KeyboardBehavior = 'none' | 'padding';

export interface SheetRenderContext {
  /** Id returned by `push`. */
  id: SheetId;
  /** Position in the open stack, 0 is the first sheet opened. */
  index: number;
  /** True when this sheet is the one on top. */
  isTop: boolean;
  /** Close this sheet. */
  dismiss: () => void;
}

export interface SheetOptions {
  /** Content of the sheet. */
  render: (ctx: SheetRenderContext) => ReactNode;
  /** Heights the sheet can rest at. Default `['auto']`. */
  snapPoints?: SnapPoint[];
  /** Index into `snapPoints` to open at. Default 0. */
  initialSnap?: number;
  /** Drag down, backdrop tap and the Android back button close the sheet. Default true. */
  dismissible?: boolean;
  /** Dim of the backdrop behind the top sheet, 0 to 1. Default 0.4. */
  backdropOpacity?: number;
  /** Show the grab handle. Default true. */
  handle?: boolean;
  /** Move the sheet up with the keyboard. Default 'padding'. */
  keyboardBehavior?: KeyboardBehavior;
  /** Called after the close animation finishes. */
  onDismiss?: () => void;
  /** Called when the sheet settles at a snap point. */
  onSnap?: (index: number) => void;
  /** Style of the sheet container (background, radius). */
  style?: StyleProp<ViewStyle>;
  /** Scale applied to the sheet beneath when a new one opens. Default 0.94. */
  stackScale?: number;
  /** Pixels the sheet beneath moves up when a new one opens. Default 12. */
  stackOffset?: number;
}

export type ResolvedSheetOptions = Required<
  Omit<SheetOptions, 'onDismiss' | 'onSnap' | 'style'>
> &
  Pick<SheetOptions, 'onDismiss' | 'onSnap' | 'style'>;

export type SheetStatus = 'open' | 'closing';

export interface SheetEntry {
  id: SheetId;
  options: ResolvedSheetOptions;
  status: SheetStatus;
}

export interface SheetActions {
  /** Open a sheet on top of the stack. Returns its id. */
  push: (options: SheetOptions) => SheetId;
  /** Close the top sheet. */
  pop: () => void;
  /** Close a specific sheet. */
  dismiss: (id: SheetId) => void;
  /** Close every sheet. */
  popAll: () => void;
  /** Change the options of an open sheet. */
  update: (id: SheetId, patch: Partial<SheetOptions>) => void;
}

export interface SheetsApi extends SheetActions {
  /** Ids of the open sheets, bottom to top. Reactive. */
  stack: SheetId[];
}
