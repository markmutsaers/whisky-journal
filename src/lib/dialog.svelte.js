// In-page replacements for confirm() and prompt(): those are blocked inside Claude and look out of place
// in an installed app anyway. Rendered by Dialog.svelte (mounted once in App.svelte).
export const dialog = $state({ open: false, message: '', input: null, okLabel: 'OK', danger: false, resolve: null });

function show(opts) {
  dialog.resolve?.(null); // only one dialog at a time
  return new Promise((resolve) => Object.assign(dialog, { open: true, input: null, okLabel: 'OK', danger: false, ...opts, resolve }));
}

/** Asks a yes/no question. Resolves true or false. */
export const ask = async (message, { okLabel = 'OK', danger = false } = {}) => (await show({ message, okLabel, danger })) === true;

/** Asks for text. Resolves the text, or null when cancelled. */
export const askText = (message, { placeholder = '' } = {}) => show({ message, input: '', placeholder });

export function close(value) {
  const r = dialog.resolve;
  Object.assign(dialog, { open: false, resolve: null });
  r?.(value);
}
