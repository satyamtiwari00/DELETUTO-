import type { Challenge } from '../types'

export const stitchDrawer: Challenge = {
  id: 'accessible-navigation-drawer',
  title: 'Accessible Navigation Drawer',
  domainId: 'software',
  subskillId: 'frontend',
  level: 'Beginner',
  estimatedMinutes: 40,
  context: 'Your team’s mobile navigation drawer opens on click, but a keyboard user cannot reliably close it with Escape or return to the menu button.',
  objective: 'Build a keyboard-usable drawer. Announce whether the menu is open, give the drawer an accessible name, and restore focus on close.',
  steps: [
    { id: 'reproduce', title: 'Trace the keyboard route', detail: 'Write down what should happen when a learner Tabs to Menu and presses Enter, then Escape.' },
    { id: 'markup', title: 'Create the trigger and panel', detail: 'Use a native button with aria-expanded and aria-controls. Give a native dialog, or a dialog-role container, a visible or programmatic name.' },
    { id: 'focus', title: 'Implement opening and closing', detail: 'Move focus inside on open; close on Escape and focus the trigger. A native modal dialog is a good starting point.' },
    { id: 'test', title: 'Test without a mouse', detail: 'Verify Enter or Space, focus inside the open drawer, Escape, and typing or navigation after close. Record observed results, not intentions.' },
    { id: 'revise', title: 'Fix one failed test', detail: 'Keep evidence of one change between your first pass and latest attempt.' },
  ],
  deliverables: [
    { id: 'drawer', label: 'Working navigation drawer', detail: 'Provide a link or describe the HTML/CSS and JavaScript used to open and close the drawer.' },
    { id: 'keyboard', label: 'Keyboard test results', detail: 'Record tests for opening, focus inside, Escape closing, and returned focus.' },
    { id: 'revision', label: 'A short revision note', detail: 'Explain one change you made after testing and what improved.' },
  ],
  hints: [
    'Use a native button and update aria-expanded at the same time as the open state. Match aria-controls to the drawer’s actual element ID.',
    'If you use a native dialog, start with showModal and verify the cancel/close events. Confirm that focus goes back to the menu trigger when you close it by any method.',
    'Test the full keyboard sequence on a narrow viewport: focus the trigger, open, Tab through controls, close with Escape, and check where focus lands.',
  ],
  criteria: [
    { id: 'trigger', label: 'Semantic trigger and state', weight: 30, description: 'A labeled native button can be activated by keyboard and accurately exposes expanded/collapsed state.', improvement: 'Use a button instead of a clickable div. Check both aria-expanded values and connect aria-controls to the panel.' },
    { id: 'dialog', label: 'Named modal drawer', weight: 30, description: 'The drawer has dialog semantics and a useful accessible name. Focus starts inside it when open.', improvement: 'Name the dialog with aria-labelledby or aria-label and verify autofocus or programmed initial focus.' },
    { id: 'keyboard', label: 'Keyboard close and proof', weight: 40, description: 'Escape closes the drawer, focus returns to the opener, and the submission describes actual keyboard test results.', improvement: 'Repeat the test without touching the mouse, then record expected vs actual results for each key action.' },
  ],
  tools: ['DELETUTO HTML/CSS draft and a browser', 'A local editor or trusted browser sandbox for running your JavaScript and testing focus'],
}
