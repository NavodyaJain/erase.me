import { copy } from '@/copy/en';

/**
 * The brand as the boards draw it: a cobalt tile with one white bar, then the name. It is built in HTML so the name uses
 * the app's own font; the same mark is in packages/ui/assets/brand for the icons.
 */
export function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark" aria-hidden="true" />
      <span>{copy.brand.name}</span>
    </span>
  );
}
