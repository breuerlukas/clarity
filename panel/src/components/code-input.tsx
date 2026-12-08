import { REGEXP_ONLY_DIGITS } from "input-otp";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

/**
 * The six digits from the authenticator app, split 3 + 3 the way the apps
 * show them. Calls onComplete once all six are in, so no button is needed. It stays
 * enabled while that request runs, so focus survives a wrong code.
 */
export function CodeInput({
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
      maxLength={6}
      pattern={REGEXP_ONLY_DIGITS}
      value={value}
      onChange={onChange}
      onComplete={onComplete}
      autoFocus
      aria-label={label}
      containerClassName="justify-center"
    >
      <InputOTPGroup>
        {[0, 1, 2].map((slot) => <InputOTPSlot key={slot} index={slot} />)}
      </InputOTPGroup>
      <InputOTPGroup>
        {[3, 4, 5].map((slot) => <InputOTPSlot key={slot} index={slot} />)}
      </InputOTPGroup>
    </InputOTP>
  );
}