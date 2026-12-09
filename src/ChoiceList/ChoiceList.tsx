import * as React from 'react';
import type { ReactNode } from 'react';
import { Card } from '../Card/Card';
import { Checkbox } from '../Checkbox/Checkbox';
import { Radio } from '../Radio/Radio';
import { FieldHint } from '../TextField/fieldText';

export interface ChoiceListOption {
  value: string;
  label: string;
  hint?: string;
  disabled?: boolean;
}

export type ChoiceListSelection = string | string[];

interface ChoiceListBaseProps {
  legend: ReactNode;
  options: ChoiceListOption[];
  description?: ReactNode;
  error?: ReactNode;
  name?: string;
  className?: string;
}

interface ChoiceListSingleProps {
  selectionMode?: 'single';
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
}

interface ChoiceListMultipleProps {
  selectionMode: 'multiple';
  value?: string[];
  defaultValue?: string[];
  onChange?: (value: string[]) => void;
}

export type ChoiceListProps = ChoiceListBaseProps &
  (ChoiceListSingleProps | ChoiceListMultipleProps);

const joinClasses = (...names: (string | false | null | undefined)[]) =>
  names.filter(Boolean).join(' ');

const ROW =
  'w-full gap-3 px-5 py-3.5 border-0 border-b-[length:var(--hairline)] border-solid border-[var(--separator)] last:border-b-0';

const toggleValue = (selected: string[], optionValue: string) =>
  selected.includes(optionValue)
    ? selected.filter((existing) => existing !== optionValue)
    : [...selected, optionValue];

export const ChoiceList = ({
  legend,
  options,
  selectionMode = 'single',
  value,
  defaultValue,
  onChange,
  description,
  error,
  name,
  className,
}: ChoiceListProps) => {
  const generatedId = React.useId();
  const groupName = name || generatedId;
  const descriptionId = `${generatedId}-description`;
  const errorId = `${generatedId}-error`;
  const isMultiple = selectionMode === 'multiple';
  const [internalValue, setInternalValue] = React.useState<ChoiceListSelection | undefined>(
    defaultValue ?? (isMultiple ? [] : undefined),
  );
  const currentValue = value === undefined ? internalValue : value;
  const selectedValues = Array.isArray(currentValue) ? currentValue : [];
  const describedBy =
    [description ? descriptionId : null, error ? errorId : null].filter(Boolean).join(' ') ||
    undefined;

  const isSelected = (optionValue: string) =>
    isMultiple ? selectedValues.includes(optionValue) : currentValue === optionValue;

  const choose = (optionValue: string) => {
    const nextValue = isMultiple ? toggleValue(selectedValues, optionValue) : optionValue;
    if (value === undefined) setInternalValue(nextValue);
    (onChange as ((next: ChoiceListSelection) => void) | undefined)?.(nextValue);
  };

  const rows = options.map((option) => {
    const rowProps = {
      name: groupName,
      value: option.value,
      label: option.label,
      hint: option.hint,
      disabled: option.disabled,
      checked: isSelected(option.value),
      onChange: () => choose(option.value),
      className: ROW,
    };
    return isMultiple ? (
      <Checkbox key={option.value} {...rowProps} />
    ) : (
      <Radio key={option.value} {...rowProps} />
    );
  });

  return (
    <fieldset
      aria-describedby={describedBy}
      className={joinClasses('m-0 flex min-w-0 flex-col gap-2 border-0 p-0', className)}
    >
      <legend className="float-left w-full px-4 py-0 text-headline text-[var(--label)]">
        {legend}
      </legend>
      <Card flush className="clear-both">
        {rows}
      </Card>
      {description ? (
        <p id={descriptionId} className="m-0 px-4 text-footnote text-[var(--label-tertiary)]">
          {description}
        </p>
      ) : null}
      {error ? (
        <FieldHint id={errorId} invalid className="px-4">
          {error}
        </FieldHint>
      ) : null}
    </fieldset>
  );
};
