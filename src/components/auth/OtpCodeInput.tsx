import {
  useEffect,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import { OTP_LENGTH, applyOtpDigitAt } from '../../lib/authHelpers';

interface OtpCodeInputProps {
  digits: string[];
  disabled?: boolean;
  autoFocusFirst?: boolean;
  onChangeDigits: (nextDigits: string[]) => void;
  onComplete: (code: string) => void;
}

/**
 * Six individual square numeric OTP inputs styled in warm ivory with a
 * Deep Forest (#233329) focus ring. Supports auto-advance on typing,
 * Backspace step-back, Left/Right navigation, pasting a 6-digit code
 * across all boxes, and automatic submission upon entering the 6th digit.
 */
export function OtpCodeInput({
  digits,
  disabled = false,
  autoFocusFirst = true,
  onChangeDigits,
  onComplete,
}: OtpCodeInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (autoFocusFirst) {
      inputRefs.current[0]?.focus();
    }
    // Only auto-focus on initial mount of the OTP view
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const focusSlot = (index: number) => {
    const target = inputRefs.current[index];
    if (target) {
      target.focus();
      target.select();
    }
  };

  const applyInput = (index: number, rawValue: string) => {
    const { nextDigits, nextFocusIndex, completedCode } = applyOtpDigitAt(
      digits,
      index,
      rawValue
    );
    onChangeDigits(nextDigits);
    focusSlot(nextFocusIndex);
    if (completedCode) {
      onComplete(completedCode);
    }
  };

  const handleKeyDown = (
    index: number,
    event: KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (digits[index]) {
        const nextDigits = [...digits];
        nextDigits[index] = '';
        onChangeDigits(nextDigits);
      } else if (index > 0) {
        const nextDigits = [...digits];
        nextDigits[index - 1] = '';
        onChangeDigits(nextDigits);
        focusSlot(index - 1);
      }
      return;
    }

    if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusSlot(index - 1);
      return;
    }

    if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      event.preventDefault();
      focusSlot(index + 1);
    }
  };

  const handlePaste = (
    index: number,
    event: ClipboardEvent<HTMLInputElement>
  ) => {
    const text = event.clipboardData.getData('text');
    if (!text) return;
    event.preventDefault();
    applyInput(index, text);
  };

  return (
    <div
      role="group"
      aria-label="6-digit verification code"
      data-testid="otp-code-input-group"
      className="grid grid-cols-6 gap-2 sm:gap-2.5"
    >
      {Array.from({ length: OTP_LENGTH }, (_, index) => (
        <input
          key={index}
          ref={(el) => {
            inputRefs.current[index] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          maxLength={1}
          disabled={disabled}
          aria-label={`Verification digit ${index + 1} of ${OTP_LENGTH}`}
          data-testid={`otp-digit-${index}`}
          value={digits[index] ?? ''}
          onChange={(e) => applyInput(index, e.target.value)}
          onKeyDown={(e) => handleKeyDown(index, e)}
          onPaste={(e) => handlePaste(index, e)}
          onFocus={(e) => e.currentTarget.select()}
          className="aspect-square w-full rounded-xl border border-[#CFD7CE] bg-[#FCF9F2] text-center font-serif text-xl font-semibold text-ink shadow-2xs transition-all focus:border-[#233329] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#233329]/30 disabled:opacity-60 sm:text-2xl"
        />
      ))}
    </div>
  );
}
