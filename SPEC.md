# rn-sheet-stack: behaviour spec

Written from the behaviour of four earlier demos (stacked modals, stacked bottom sheet, Skia bottom sheet,
scrollable bottom sheet) and from what a production sheet system needs. The implementation is built from
this document only.

## Goal

One provider at the app root. Any component calls `useSheets()` and pushes sheets. Sheets stack: each new
sheet slides up over the previous one, the previous ones scale down and dim like a card stack. Dismiss by
drag, backdrop tap, Android back button, or code. Everything animates on the UI thread.

## Public API

```ts
<SheetProvider>            // once, at the root, inside GestureHandlerRootView and SafeAreaProvider
  <App />
</SheetProvider>

const sheets = useSheets()
const id = sheets.push({ render: ({ dismiss, id }) => <Content />, snapPoints: ['50%', '90%'], ... })
sheets.pop()               // close the top sheet
sheets.dismiss(id)         // close a specific sheet
sheets.popAll()            // close everything
sheets.update(id, patch)   // change options of an open sheet
sheets.stack               // read-only array of open sheet ids (reactive)
```

Options per sheet:

| option | type | default | meaning |
|---|---|---|---|
| render | (ctx) => ReactNode | required | ctx has `id`, `dismiss()`, `index`, `isTop` |
| snapPoints | (number \| `${n}%`)[] | ['auto'] | heights the sheet can rest at; 'auto' fits content |
| initialSnap | number | 0 | index into snapPoints to open at |
| dismissible | boolean | true | drag down, backdrop tap and back button close it |
| backdropOpacity | number | 0.4 | dim of the backdrop behind the top sheet |
| handle | boolean | true | show the grab handle |
| keyboardBehavior | 'none' \| 'padding' | 'padding' | move the sheet up with the keyboard |
| onDismiss | () => void | | called after the close animation finishes |
| onSnap | (index) => void | | called when the sheet settles at a snap point |
| style | ViewStyle | | sheet container style (radius, background) |
| stackScale | number | 0.94 | scale applied to the sheet beneath when a new one opens |
| stackOffset | number | 12 | pixels the sheet beneath moves up when a new one opens |

## Behaviour

Open: sheet translates from below the screen to its initial snap point with a spring. Backdrop fades in.
If a sheet is already open, it scales by `stackScale`, moves up by `stackOffset`, and dims slightly.
A third sheet repeats this on the second; the first goes a step further back. Never more than three
visible layers; deeper ones are hidden.

Drag: a pan on the handle or the sheet body moves it with the finger. Dragging above the top snap point
has rubber-band resistance. On release, velocity and position choose the nearest snap point; a fast downward
fling or a release below half of the lowest snap point dismisses when `dismissible`. Non-dismissible sheets
rubber-band at the lowest snap point instead.

Scrollable content: a ScrollView inside the sheet scrolls normally. When the scroll is at the top and the
user drags down, the gesture is handed to the sheet, so it collapses or dismisses. Use the exported
`SheetScrollView` for this.

Dismiss: sheet translates below the screen, backdrop fades out, the sheet beneath returns to full scale,
`onDismiss` fires after the animation. Backdrop tap and Android hardware back close the top sheet only.

Keyboard: with `keyboardBehavior: 'padding'`, the sheet translates up by the keyboard height while it is
showing, and back when it hides.

Safe area: content gets bottom inset padding; the top snap point respects the top inset.

Reduced motion: when the OS reduce-motion setting is on, springs become short timing animations.

Accessibility: the sheet is announced as a modal; backdrop has an accessible "Close" action; focus moves
into the sheet on open.

## Non-goals for v1

Horizontal paging inside sheets, Skia-rendered backgrounds, detached (floating) sheets. These can come
later as separate components on top of the same engine.

## Example app screens

1. Basics: one sheet, snap points 40% and 90%, scrollable list.
2. Stack: action sheet, then confirm sheet, then success sheet, three deep.
3. Form: text inputs showing keyboard handling, non-dismissible until submitted.
4. Playground: sliders for stackScale, stackOffset, backdrop opacity.
