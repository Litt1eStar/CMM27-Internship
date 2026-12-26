import { Chip } from './ui';

/** Titled set of chips. `selected` is a value, or a list when several can be chosen. */
export default function FilterGroup({ title, options, selected, onPick }) {
  const on = (v) => (Array.isArray(selected) ? selected.includes(v) : selected === v);
  return (
    <fieldset className="mt-5 first:mt-0">
      <legend className="mb-2 font-semibold">{title}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => <Chip key={o.value} selected={on(o.value)} onClick={() => onPick(o.value)}>{o.label}</Chip>)}
      </div>
    </fieldset>
  );
}
