import * as React from 'react';
import { FIELD_LABEL_TONE, FieldHint } from '../TextField/fieldText';

export type VCSize = 'xxxs' | 'xxs' | 'xs' | 'xs-sm' | 'sm' | 'md' | 'lg';

export interface VerificationCodeInputProps {
  length?: number;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  groupAfter?: number;
  size?: VCSize;
  label?: string;
  hint?: string;
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  className?: string;
}

const joinClasses = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');

const CELL_SIZES: Record<VCSize, string> = {
  xxxs: 'w-[var(--control-md)] h-[var(--control-md)] text-callout rounded-[var(--corner-md)]',
  xxs: 'w-[var(--control-lg)] h-[var(--control-lg)] text-body rounded-[var(--corner-md)]',
  xs: 'w-[var(--row)] h-[var(--row)] text-title3 rounded-[var(--corner-md)]',
  'xs-sm':
    'w-[var(--code-cell-xs-sm-width)] h-[var(--code-cell-xs-sm-height)] text-[length:var(--code-cell-xs-sm-digit)] rounded-[var(--corner-md)]',
  sm: 'w-[var(--row-tall)] h-[var(--row-tall)] text-title1 rounded-[var(--corner-lg)]',
  md: 'w-18 h-18 text-large-title rounded-[var(--corner-lg)]',
  lg: 'w-24 h-24 text-display rounded-[var(--corner-xl)]',
};

const INVALID_CELL = joinClasses(
  'shadow-[inset_0_0_0_var(--stroke-strong)_var(--field-ring-critical)]',
  'focus:outline-[length:var(--focus-width)] focus:outline-solid focus:outline-offset-[var(--focus-offset)] focus:outline-[var(--focus-color-critical)]',
);

const CODE_CHARACTER = /[^0-9a-zA-Z]/g;

const WHOLE_CODE_INPUT_TYPES = new Set([
  'insertReplacementText',
  'insertFromPaste',
  'insertFromDrop',
]);
const TYPING_INPUT_TYPES = new Set(['insertText', 'insertCompositionText']);

export const VerificationCodeInput = ({
  length = 6,
  value,
  defaultValue = '',
  onChange,
  groupAfter,
  size = 'sm',
  label,
  hint,
  invalid = false,
  disabled = false,
  required = false,
  className,
}: VerificationCodeInputProps) => {
  const fieldId = React.useId();
  const hintId = `${fieldId}-hint`;
  const [internalCode, setInternalCode] = React.useState(defaultValue);
  const code = value === undefined ? internalCode : value;
  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

  const fillFrom = (index: number, characters: string) => {
    const accepted = characters.slice(0, length - index);
    const replacedCount = Math.max(accepted.length, 1);
    const padded = code.padEnd(length, ' ');
    const nextCode = (
      padded.substring(0, index) +
      accepted.padEnd(replacedCount, ' ') +
      padded.substring(index + replacedCount)
    ).replace(/\s+$/, '');
    if (value === undefined) setInternalCode(nextCode);
    onChange?.(nextCode);
    if (accepted) inputRefs.current[Math.min(index + accepted.length, length - 1)]?.focus();
  };

  const handleCellChange = (
    index: number,
    current: string,
    typed: string,
    inputType: string | undefined,
  ) => {
    const characters = typed.replace(CODE_CHARACTER, '');
    if (characters === current) return;
    const isWholeCode =
      WHOLE_CODE_INPUT_TYPES.has(inputType ?? '') ||
      (!TYPING_INPUT_TYPES.has(inputType ?? '') && characters.length >= length);
    if (isWholeCode) {
      fillFrom(characters.length >= length ? 0 : index, characters);
      return;
    }
    const isReplacingCharacter = Boolean(current) && characters.length === 2;
    fillFrom(index, isReplacingCharacter ? characters.replace(current, '') || current : characters);
  };

  const handleCellPaste = (index: number, event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(CODE_CHARACTER, '');
    if (pasted) fillFrom(pasted.length >= length ? 0 : index, pasted);
  };

  const cells = Array.from({ length }, (_unused, index) => {
    const character = code[index] || '';
    const hasSeparator = Boolean(groupAfter) && index > 0 && index % (groupAfter ?? 1) === 0;
    return (
      <React.Fragment key={index}>
        {hasSeparator ? (
          <span
            aria-hidden="true"
            className="flex-none w-2.5 h-0.5 rounded-full bg-[var(--label-tertiary)]"
          />
        ) : null}
        <input
          ref={(element) => {
            inputRefs.current[index] = element;
          }}
          inputMode="numeric"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          disabled={disabled}
          aria-label={`Digit ${index + 1} of ${length}`}
          aria-invalid={invalid || undefined}
          aria-describedby={hint ? hintId : undefined}
          value={character}
          onChange={(event) =>
            handleCellChange(
              index,
              character,
              event.target.value,
              (event.nativeEvent as InputEvent).inputType,
            )
          }
          onPaste={(event) => handleCellPaste(index, event)}
          onKeyDown={(event) => {
            if (event.key === 'Backspace' && !character) inputRefs.current[index - 1]?.focus();
          }}
          className={joinClasses(
            'fs-mask flex-none p-0 border-0 text-center font-medium tabular-nums font-[inherit] text-[var(--label)] bg-[var(--bg)] outline-none',
            'transition-shadow duration-[var(--duration-fade)] ease-[var(--ease-standard)]',
            CELL_SIZES[size],
            invalid
              ? INVALID_CELL
              : 'shadow-[inset_0_0_0_var(--hairline)_var(--control-border)] focus:shadow-[inset_0_0_0_var(--stroke-strong)_var(--focus-color)]',
            disabled && 'cursor-not-allowed',
          )}
        />
      </React.Fragment>
    );
  });

  return (
    <div
      className={joinClasses(
        'flex flex-col gap-1.5',
        disabled && 'opacity-[var(--opacity-disabled)]',
        className,
      )}
    >
      {label ? (
        <span className={FIELD_LABEL_TONE.default}>
          {label}
          {required ? (
            <span className="text-[var(--critical)]" aria-hidden="true">
              {' '}
              *
            </span>
          ) : null}
        </span>
      ) : null}
      <div
        className="inline-flex items-center gap-2"
        role="group"
        aria-label={label || 'Verification code'}
      >
        {cells}
      </div>
      {hint ? (
        <FieldHint id={hintId} invalid={invalid}>
          {hint}
        </FieldHint>
      ) : null}
    </div>
  );
};
