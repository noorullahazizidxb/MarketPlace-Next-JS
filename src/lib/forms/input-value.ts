/**
 * Value-sync rules shared by the text input atoms.
 *
 * A controlled input must receive a string on every render: React treats
 * `value={undefined}` as uncontrolled, so a field that starts empty and later
 * gets a value would switch modes (and warn). Browsers, password managers and
 * extensions can also write a value into the DOM without a React input event;
 * a controlled field would wipe that value on its next render unless it is
 * handed back to the owner first.
 */

export type InputScalar = string | number | null | undefined;

/** The string a controlled `<input value>` should render for any stored value. */
export function toInputValue(value: InputScalar): string {
  return value === null || value === undefined ? "" : String(value);
}

/**
 * Returns the DOM value when it was changed outside React (so the owner can
 * adopt it), or `null` when the DOM already shows the controlled value.
 */
export function unsyncedDomValue(domValue: string, controlledValue: InputScalar): string | null {
  return domValue === toInputValue(controlledValue) ? null : domValue;
}

/** Joins element ids for `aria-describedby`, dropping empty entries. */
export function describedBy(...ids: ReadonlyArray<string | false | null | undefined>): string | undefined {
  const joined = ids.filter((id): id is string => typeof id === "string" && id.length > 0).join(" ");
  return joined.length > 0 ? joined : undefined;
}

/**
 * Values the DOM shows but the form state never received (a password manager
 * that fills fields without input events). Adopt them before validating so
 * what the user sees is what gets submitted.
 */
export function domOnlyValues<Name extends string>(
  names: readonly Name[],
  stateValue: (name: Name) => InputScalar,
  domValue: (name: Name) => string | null,
): Array<readonly [Name, string]> {
  const pending: Array<readonly [Name, string]> = [];
  for (const name of names) {
    const shown = domValue(name);
    if (shown !== null && unsyncedDomValue(shown, stateValue(name)) !== null) pending.push([name, shown]);
  }
  return pending;
}

/** Current DOM value of a named text control in a form, or `null` when there is none. */
export function readFormControlValue(form: HTMLFormElement, name: string): string | null {
  const control = form.elements.namedItem(name);
  return control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement ? control.value : null;
}
