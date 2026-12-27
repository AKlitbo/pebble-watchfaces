/**
 * The text box that saves once the wearer is done typing, for a name or a settings row.
 */

import type { JSX } from 'preact';
import { useSaveNow } from '../../store/context';
import { useCommitField } from './commit-field.ts';

type InputProps = Omit<JSX.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onInput' | 'onChange' | 'onBlur' | 'onKeyDown'>;

interface CommitFieldProps extends InputProps {
  value: string;
  /** Saves what was typed, as the box lets go. */
  onCommit: (text: string) => void;
  /** Hears the text as it is typed, and null once it is saved, for a line that checks it as the wearer types. */
  onDraft?: (text: string | null) => void;
}

/**
 * A text input that shows what is being typed and saves it on blur, Enter, or as it leaves the page.
 *
 * @param props The saved value, what saves a new one, and the input's own attributes.
 * @return The input.
 */
export function CommitField({ value, onCommit, onDraft, ...rest }: CommitFieldProps) {
  const field = useCommitField(value, onCommit, onDraft, useSaveNow());

  return <input {...rest} value={field.text} onInput={(event) => field.onInput((event.target as HTMLInputElement).value)} onBlur={field.onBlur} onKeyDown={(event) => field.onKeyDown(event.key)} />;
}
