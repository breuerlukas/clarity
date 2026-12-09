import { Fragment } from "react";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

const SETUP_CODE_LENGTH = 12;
const GROUPS = [0, 4, 8];

/**
 * The setup code from the server log, three groups of four like the log
 * prints it. Pasting the whole line with dashes works; letters turn upper
 * case. Each group of four is one joined block with a dash between, so it
 * reads like the log line. The slots share the width, since twelve fixed
 * ones overflow a phone.
 */
export function SetupCodeInput({
  value,
  onChange,
  onComplete,
  label,
}: {
  value: string;
  onChange: (code: string) => void;
  onComplete?: (code: string) => void;
  label: string;
}) {
  return (
    <InputOTP
      maxLength={SETUP_CODE_LENGTH}
      pattern="^[A-Za-z0-9]*$"
      pasteTransformer={(pasted) => pasted.replace(/[\s-]/g, "").toUpperCase()}
      value={value}
      onChange={(code) => onChange(code.toUpperCase())}
      onComplete={onComplete}
      autoComplete="off"
      autoFocus
      aria-label={label}
      containerClassName="w-full gap-1.5"
    >
      {GROUPS.map((start) => (
        <Fragment key={start}>
          {start > 0 && (
            <span aria-hidden="true" className="h-0.5 w-2 shrink-0 rounded-full bg-muted-foreground/50" />
          )}
          <InputOTPGroup className="flex-1 gap-0 rounded-xl bg-ground">
            {[0, 1, 2, 3].map((offset) => (
              <InputOTPSlot
                key={offset}
                index={start + offset}
                className="h-12 w-auto min-w-0 flex-1 rounded-none bg-transparent text-base first:rounded-l-xl last:rounded-r-xl not-first:border-l-line"
              />
            ))}
          </InputOTPGroup>
        </Fragment>
      ))}
    </InputOTP>
  );
}