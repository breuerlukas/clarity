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
 * case. The slots share the width, since twelve fixed ones overflow a phone.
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
      containerClassName="w-full gap-2"
    >
      {GROUPS.map((start) => (
        <InputOTPGroup key={start} className="flex-1 gap-1">
          {[0, 1, 2, 3].map((offset) => (
            <InputOTPSlot
              key={offset}
              index={start + offset}
              className="h-12 w-auto min-w-0 flex-1 rounded-lg text-base"
            />
          ))}
        </InputOTPGroup>
      ))}
    </InputOTP>
  );
}