"use client";

import {
  type CSSProperties,
  type ChangeEvent,
  type FocusEvent,
  type InputHTMLAttributes,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  forwardRef,
  useId,
} from "react";
import { cn } from "../../lib/cn";
import { describedBy, toInputValue, unsyncedDomValue } from "@/lib/forms/input-value";

/**
 * TextInputField — floating-label input atom.
 *
 * `label` is the visual placeholder: it rests inside the field and floats when
 * the field is focused, has a value or was autofilled. That state is read by
 * CSS from the input itself (`:focus`, `:placeholder-shown`, `:autofill`), so
 * it can never disagree with what the input shows — including values written
 * by the browser, a password manager or `reset()` without a React event.
 * The input always reserves room for the floated label, so the field never
 * changes height while the user types.
 *
 * Works controlled (`value` + `onChange(value: string)`) and uncontrolled
 * (react-hook-form `{...register(name)}`: `onChange(event)` + forwarded ref).
 * Do not pass a user-facing `placeholder`; a space sentinel is locked in.
 */

type BaseTextInputFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value" | "defaultValue" | "placeholder"
> & {
  label: string;
  error?: string | boolean;
  helperText?: string;
  icon?: ReactNode | null;
  suffix?: ReactNode | null;
  /** Decorative classes for the bordered shell (not the inner input). */
  className?: string;
  /** Optional classes for the inner input only. */
  inputClassName?: string;
};

type ControlledProps = BaseTextInputFieldProps & {
  value: string | number;
  onChange: (value: string) => void;
};

type UncontrolledProps = BaseTextInputFieldProps & {
  value?: never;
  defaultValue?: string | number;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
};

type TextInputFieldProps = ControlledProps | UncontrolledProps;

type TextInputFieldComponent = {
  (props: ControlledProps & RefAttributes<HTMLInputElement>): ReactElement | null;
  (props: UncontrolledProps & RefAttributes<HTMLInputElement>): ReactElement | null;
  displayName?: string;
};

/**
 * The input always reserves room for the floated label. Set inline because the
 * unlayered `[data-slot="input"] { padding-block }` rule in globals.css would
 * override a Tailwind utility class.
 */
const FIXED_INPUT_PADDING: CSSProperties = {
  paddingBlockStart: "var(--text-input-padding-block-start)",
  paddingBlockEnd: "var(--text-input-padding-block-end)",
};

/** Presence of `value` (even `undefined` at runtime) marks the caller as the owner of the value. */
function isControlled(props: TextInputFieldProps): props is ControlledProps {
  return "value" in props;
}

export const TextInputField = forwardRef<HTMLInputElement, TextInputFieldProps>(
  (props, ref) => {
    const {
      label,
      error,
      helperText,
      className,
      inputClassName,
      icon,
      suffix,
      id,
      disabled,
      required,
      type,
      onFocus,
      onBlur,
      value: _value,
      onChange: _onChange,
      "aria-describedby": ariaDescribedBy,
      ...rest
    } = props;

    const generatedId = useId();
    const inputId = id || generatedId;
    const errorMessage = typeof error === "string" && error.length > 0 ? error : undefined;
    const hasError = Boolean(error);
    const errorId = errorMessage ? `${inputId}-error` : undefined;
    const helperId = !hasError && helperText ? `${inputId}-helper` : undefined;
    const valueProps = isControlled(props) ? { value: toInputValue(props.value) } : {};

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
      if (isControlled(props)) props.onChange(event.currentTarget.value);
      else props.onChange?.(event);
    };

    /** Hands a value written outside React (autofill, extensions) back to a controlled owner. */
    const adoptDomValue = (event: FocusEvent<HTMLInputElement>) => {
      if (!isControlled(props)) return;
      const pending = unsyncedDomValue(event.currentTarget.value, props.value);
      if (pending !== null) props.onChange(pending);
    };

    const handleFocus = (event: FocusEvent<HTMLInputElement>) => {
      adoptDomValue(event);
      onFocus?.(event);
    };

    const handleBlur = (event: FocusEvent<HTMLInputElement>) => {
      adoptDomValue(event);
      onBlur?.(event);
    };

    return (
      <div className="w-full">
        <div
          data-control-shell
          data-invalid={hasError || undefined}
          className={cn(
            "group relative flex w-full flex-row items-center gap-1.5 rounded-squircle border bg-background",
            "px-[var(--ctrl-px)]",
            "transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none",
            hasError ? "border-destructive/60" : "border-border/60 hover:border-border",
            "has-[input:focus-visible]:ring-[3px]",
            hasError
              ? "has-[input:focus-visible]:border-destructive has-[input:focus-visible]:ring-destructive/25"
              : "has-[input:focus-visible]:border-ring has-[input:focus-visible]:ring-ring/40",
            disabled && "cursor-not-allowed opacity-50",
            className,
          )}
        >
          {icon !== undefined && icon !== null && (
            <span
              className={cn(
                "flex shrink-0 items-center justify-center text-muted-foreground transition-colors duration-200",
                "group-focus-within:text-foreground [&_svg]:app-icon-sm",
                hasError && "text-destructive group-focus-within:text-destructive",
              )}
              aria-hidden="true"
            >
              {icon}
            </span>
          )}

          <div className="relative min-w-0 flex-1 self-stretch">
            <input
              ref={ref}
              id={inputId}
              data-slot="input"
              type={type}
              disabled={disabled}
              required={required}
              {...rest}
              {...valueProps}
              placeholder=" "
              className={cn(
                "peer block h-full min-h-[var(--ctrl-h)] w-full border-0 bg-transparent outline-none",
                "app-text-body text-foreground caret-primary",
                "px-0",
                type === "number" &&
                  "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
                disabled && "cursor-not-allowed",
                inputClassName,
              )}
              style={FIXED_INPUT_PADDING}
              onChange={handleChange}
              onFocus={handleFocus}
              onBlur={handleBlur}
              aria-invalid={hasError || undefined}
              aria-describedby={describedBy(errorId, helperId, ariaDescribedBy)}
            />

            <label
              htmlFor={inputId}
              className={cn(
                "pointer-events-none absolute start-0 top-1/2 max-w-full -translate-y-1/2 truncate leading-none",
                "app-text-body text-muted-foreground",
                "transition-[top,transform,font-size,color] duration-200 ease-out motion-reduce:transition-none",
                "peer-focus:top-[var(--text-input-label-float-y)] peer-focus:translate-y-0 peer-focus:app-text-label peer-focus:text-foreground/80",
                "peer-[:not(:placeholder-shown)]:top-[var(--text-input-label-float-y)] peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:app-text-label peer-[:not(:placeholder-shown)]:text-foreground/80",
                "peer-autofill:top-[var(--text-input-label-float-y)] peer-autofill:translate-y-0 peer-autofill:app-text-label",
                hasError && "text-destructive peer-focus:text-destructive peer-[:not(:placeholder-shown)]:text-destructive",
              )}
            >
              {label}
              {required && (
                <span className="ms-1 text-destructive" aria-hidden="true">
                  *
                </span>
              )}
            </label>
          </div>

          {suffix !== undefined && suffix !== null && (
            <div className="flex shrink-0 items-center justify-center text-muted-foreground transition-colors duration-200 group-focus-within:text-foreground">
              {suffix}
            </div>
          )}
        </div>

        {errorMessage && (
          <p
            id={errorId}
            className="mt-1 ps-[var(--text-input-padding-inline)] app-text-label text-destructive"
            role="alert"
          >
            {errorMessage}
          </p>
        )}
        {helperId && (
          <p
            id={helperId}
            className="mt-1 ps-[var(--text-input-padding-inline)] app-text-label text-muted-foreground"
          >
            {helperText}
          </p>
        )}
      </div>
    );
  },
) as TextInputFieldComponent;

TextInputField.displayName = "TextInputField";
