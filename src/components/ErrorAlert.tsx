import React from 'react';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, X, ArrowRight } from 'lucide-react';

interface ErrorAlertProps {
  mode?: 'signin' | 'signup' | 'all';
  localError?: string | null;
  onClearLocalError?: () => void;
  onSwitchToSignIn?: () => void;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({
  mode = 'all',
  localError,
  onClearLocalError,
  onSwitchToSignIn
}) => {
  const { authError, registrationError, clearAuthError, clearRegistrationError } = useAuth();

  // Determine which error message to display based on the active tab mode
  const activeError =
    localError ||
    (mode === 'signup'
      ? registrationError || authError
      : mode === 'signin'
      ? authError
      : authError || registrationError);

  if (!activeError) return null;

  const handleDismiss = () => {
    if (onClearLocalError) onClearLocalError();
    clearAuthError();
    clearRegistrationError();
  };

  const isAlreadyRegistered =
    activeError.includes('already registered') ||
    activeError.includes('already in use') ||
    activeError.includes('already-in-use');

  return (
    <div
      role="alert"
      className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs shadow-2xs animate-in fade-in duration-150 space-y-2 relative"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start space-x-2.5">
          <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
          <div className="flex-1 pr-4">
            <span className="font-semibold block text-red-900 mb-0.5">
              Authentication Notice
            </span>
            <p className="text-red-700 leading-relaxed">{activeError}</p>
          </div>
        </div>

        {/* Dismiss Button */}
        <button
          type="button"
          onClick={handleDismiss}
          className="text-red-400 hover:text-red-700 p-1 rounded-md hover:bg-red-100/70 transition-colors"
          title="Dismiss alert"
          aria-label="Dismiss error message"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Actionable prompt for email already registered */}
      {isAlreadyRegistered && mode === 'signup' && onSwitchToSignIn && (
        <div className="pt-2 border-t border-red-200/80 flex items-center justify-between">
          <span className="text-[11px] text-red-600">
            Account already exists with this email address.
          </span>
          <button
            type="button"
            onClick={() => {
              handleDismiss();
              onSwitchToSignIn();
            }}
            className="inline-flex items-center space-x-1 font-bold text-emerald-800 hover:text-emerald-950 bg-white hover:bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-300 text-[11px] shadow-2xs transition-colors"
          >
            <span>Switch to Sign In</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
