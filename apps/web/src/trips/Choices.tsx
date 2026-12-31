/** One answer out of a few, with targets big enough for wet hands. */
export function Choices({
  legend,
  name,
  options,
  required,
  defaultValue,
  onChange,
}: {
  legend: string;
  name: string;
  options: { value: string; label: string }[];
  required?: boolean;
  defaultValue?: string | undefined;
  onChange?: (value: string) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1 font-bold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value, label }) => (
          <label
            key={value}
            className="relative flex min-h-13 min-w-20 grow items-center justify-center rounded-xl border-2 border-deep px-4 has-checked:bg-deep has-checked:font-bold has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-float"
          >
            <input
              type="radio"
              name={name}
              value={value}
              required={required}
              defaultChecked={value === defaultValue}
              onChange={() => onChange?.(value)}
              className="absolute inset-0 appearance-none outline-none"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
