import { useCallback, useEffect, useState } from 'react';
import { Delete, ShieldCheck, X } from 'lucide-react';
import { formatNumber } from '../i18n/format';
import { getTranslations, LanguageCode } from '../i18n/translations';

interface MathChallenge {
  a: number;
  b: number;
  answer: number;
}

function createChallenge(): MathChallenge {
  const a = 5 + Math.floor(Math.random() * 11); // 5..15
  const b = 5 + Math.floor(Math.random() * 11); // 5..15
  return { a, b, answer: a + b };
}

interface ParentGateModalProps {
  language: LanguageCode;
  onPass: () => void;
  onCancel: () => void;
}

export function ParentGateModal({ language, onPass, onCancel }: ParentGateModalProps) {
  const [challenge, setChallenge] = useState<MathChallenge>(() => createChallenge());
  const [inputValue, setInputValue] = useState('');
  const [errorVisible, setErrorVisible] = useState(false);

  const tr = getTranslations(language);
  const pg = tr.parentGate;

  const appendDigit = useCallback((digit: string) => {
    setErrorVisible(false);
    setInputValue((prev) => (prev.length >= 3 ? prev : prev + digit));
  }, []);

  const handleBackspace = useCallback(() => {
    setErrorVisible(false);
    setInputValue((prev) => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    setErrorVisible(false);
    setInputValue('');
  }, []);

  const handleSubmit = useCallback(() => {
    if (!inputValue) return;
    const numeric = Number.parseInt(inputValue, 10);
    if (numeric === challenge.answer) {
      onPass();
      return;
    }
    setErrorVisible(true);
    setInputValue('');
    setChallenge(createChallenge());
  }, [challenge.answer, inputValue, onPass]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCancel();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (/^\d$/.test(e.key)) {
        e.preventDefault();
        appendDigit(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendDigit, handleBackspace, handleSubmit, onCancel]);

  const keypadDigits = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div
      className="setup-modal-safe absolute inset-0 z-50 flex items-center justify-center bg-slate-950/82"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-gate-heading"
    >
      <section className="setup-modal-panel w-full max-w-sm overflow-hidden rounded-2xl bg-slate-900 border-2 border-sky-400/75 p-3 shadow-2xl flex flex-col gap-2">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-400/50 shrink-0">
              <ShieldCheck className="w-4 h-4 text-sky-300" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="parent-gate-heading"
                className="text-sm sm:text-base font-bold text-slate-50 leading-tight truncate"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {pg.title}
              </h2>
              <p className="text-[10px] text-slate-400 leading-tight truncate">{pg.subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label={tr.common.close}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 active:scale-95 transition-transform shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Equation & Answer Display */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2">
          <div className="rounded-xl bg-slate-950/85 border border-slate-800 px-3 py-2 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] font-medium text-slate-400">{pg.prompt}</div>
              <div
                dir="ltr"
                className="font-mono text-xl sm:text-2xl font-bold tabular-nums text-amber-300 tracking-wide"
              >
                {formatNumber(challenge.a, language)} + {formatNumber(challenge.b, language)} = ?
              </div>
            </div>

            <div
              dir="ltr"
              aria-live="polite"
              className={`min-w-[68px] h-10 px-2.5 rounded-lg border-2 flex items-center justify-center font-mono text-lg font-bold tabular-nums ${
                errorVisible
                  ? 'bg-rose-950/60 border-rose-400 text-rose-200'
                  : inputValue
                    ? 'bg-slate-900 border-sky-400 text-slate-50'
                    : 'bg-slate-900/70 border-slate-700 text-slate-500'
              }`}
            >
              {inputValue ? formatNumber(inputValue, language) : '—'}
            </div>
          </div>

          {errorVisible && (
            <p
              role="alert"
              className="text-center text-[11px] font-bold text-rose-300 leading-tight"
            >
              {pg.wrongAnswer}
            </p>
          )}

          {/* Compact Touch Numeric Keypad */}
          <div className="grid grid-cols-3 gap-1.5" dir="ltr">
            {keypadDigits.map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => appendDigit(digit)}
                className="min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 border border-slate-700 font-mono text-base font-bold text-slate-100 transition-all"
              >
                {formatNumber(digit, language)}
              </button>
            ))}

            <button
              type="button"
              onClick={handleClear}
              className="min-h-[38px] rounded-xl bg-slate-950/90 hover:bg-slate-800 active:scale-95 border border-slate-700 text-xs font-bold text-slate-300 transition-all"
            >
              {pg.clearBtn}
            </button>

            <button
              type="button"
              onClick={() => appendDigit('0')}
              className="min-h-[38px] rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 border border-slate-700 font-mono text-base font-bold text-slate-100 transition-all"
            >
              {formatNumber('0', language)}
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              aria-label="Backspace"
              className="min-h-[38px] rounded-xl bg-slate-950/90 hover:bg-slate-800 active:scale-95 border border-slate-700 flex items-center justify-center text-slate-300 transition-all"
            >
              <Delete className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            disabled={!inputValue}
            onClick={handleSubmit}
            className={`min-h-[42px] w-full rounded-xl font-bold text-sm border-2 transition-all ${
              inputValue
                ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 border-slate-950 shadow-[0_3px_0_#090D16] active:translate-y-0.5 active:shadow-none'
                : 'bg-slate-800/70 text-slate-500 border-slate-800 cursor-not-allowed'
            }`}
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {pg.verifyBtn}
          </button>
        </div>
      </section>
    </div>
  );
}
