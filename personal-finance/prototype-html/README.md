# Personal Finance HTML prototype

Open `index.html` in a browser. No build step. No JavaScript.

## `index.html`

- All 368 screens of `../figcraft/fitur-1-3.figcraft`, with the tap links of the design.
- The guide panel lists the screens by feature and flow. Use **Sebelumnya** and **Berikutnya** to move in a flow.
- The theme buttons switch between light, auto and dark. Light is the default, as in the design.
- A script generates `index.html` and `screens.css` from the design file. Do not edit these two files by hand.
- Form values are fixed, as drawn in the design. A paid bill does not change the other screens.
- After you move a limit, the budget, category, change limit and home screens show the new limits. All other screens show the values before the move.

## `forms.html`

- The hand-built screens. The add budget form checks the amount and the category with CSS.
- After you save a limit for 25 Des – 24 Jan, the next screen shows the values that you entered. A page reload clears them.
- When a category is over its limit, a button on the budget screen moves a limit from another category, for this period only. Select **Hiburan**, **Transportasi** or **Belanja Harian** as the source. The panel shows the new percentage of the source. The result stays until you open a different screen. A moved limit alone does not send the 80% reminder, so no reminder shows here.
- Each bill is also a budget item. The budget screens show it below **Dari tagihan**. The limit for 25 Des – 24 Jan is an example from the bill schedule: Rp 350.000 + Rp 620.000 + Rp 485.000 = Rp 1.455.000.
- To add, edit, move or stop a bill, or to select a bill reminder, use `index.html`. `forms.html` does not have these screens. The same applies to shared wallets.
- `styles.css` holds its design tokens from `../design.md`.

## Navigation

- Each screen, sheet and menu has an `<a class="anchor" name="...">` immediately before it. CSS `:target` shows the element after the anchor.
- Do not change `name` to `id`. The OpenBot preview only scrolls to an element that has the `id`, and the screen does not change.

All numbers are sample data. `fonts/Manrope.ttf` is the Manrope font (OFL).
