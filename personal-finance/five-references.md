# General form review | 04–08
22 December 2026 · Mobile · Filled examples · Proposal only

Compare the same values and labels in each column. Rows show Ubah transaksi (CAT-5), Tambah dompet (CAT-1) and Buat target (KAY-2). Baseline: general-forms.figcraft, first column in each row, plus the supplied five-field screenshot. Use the existing header, Manrope and bottom save action. Do not add a separate review step.

| Column and component | Evidence checked on 22 December | Design decision and trade-off | Check |
| --- | --- | --- | --- |
| 04 Sejajar · General/Ledger | [GOV.UK Summary list](https://design-system.service.gov.uk/components/summary-list/) pairs keys and values for review. | Adapt the pairs for editing. Use a filled area for the value. Switch to stacked labels when width is limited. | The longest wallet label fits the 400-unit example. Narrow widths need a test. |
| 05 Sorotan · General/Spotlight | [GOV.UK Text input](https://design-system.service.gov.uk/components/text-input/) places short labels above inputs. The local Hening amount component gives the number priority. | Use a high-contrast amount panel. Keep all other fields visible. Avoid this layout if no amount matters. | All three currency values fit. Test longer amounts before release. |
| 06 Label tepi · General/Outline | [Material UI Text Field, Basic TextField](https://mui.com/material-ui/react-text-field/) compares outlined, filled and standard controls. | Keep labels in the top border after entry. This uses more space. | The border clears the label in the samples. Dynamic widths need testing. |
| 07 Jalur ikon · General/Rail | [W3C Grouping Controls](https://www.w3.org/WAI/tutorials/forms/grouping/) calls for visual and programmatic grouping. Local Form/Group supplies icon shapes. | Connect related fields with a line and keep labels. The line is decorative. Avoid it if users interpret the form as a required sequence. | All 3 rows end at the last icon. Verify spoken labels on a device. |
| 08 Fokus · General/Expand | [W3C Labeling Controls](https://www.w3.org/WAI/tutorials/forms/labels/) explains how to identify each control. [Google Calendar Android, edit an event](https://support.google.com/calendar/answer/72143?hl=en&co=GENIE.Platform%3DAndroid) documents editing details then saving. | Expand the active field while keeping other values visible. This expansion is our proposal. The source does not establish its usability. | The name is shown active in each example. Movement and focus are untested. |

## Verification
All 15 screens retain their original label and value pairs. Direct screen children refer to components. Each proposed field exposes Field and Value. The 32 component definitions returned no findings in the FigCraft static accessibility check. The boards use fixed positions at 400 × 870. Some colors and dimensions are local. This is a light-mode comparison, not a production library.

## Before adoption
Test tap and focus order from top to bottom. Announce the label and value. Open a picker for a chevron. Preserve other inputs after an error. Show an inline correction and return focus to the invalid field. Check empty values, 320-unit width, 200% type, dark mode, screen readers, keyboard overlap and variant changes. No runtime tests or user study were performed.
