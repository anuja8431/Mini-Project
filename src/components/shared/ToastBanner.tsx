import React from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

interface ToastBannerProps {
  type: 'success' | 'error';
  message: string | null;
  onDismiss?: () => void;
}

export const ToastBanner: React.FC<ToastBannerProps> = ({ type, message, onDismiss }) => {
  if (!message) return null;

  const isSuccess = type === 'success';
  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-2xs ${
        isSuccess
          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
          : 'bg-red-50 border-red-200 text-red-900'
      }`}
    >
      <div className="flex items-center space-x-2">
        {isSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
        )}
        <span className="font-medium">{message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="p-1 rounded hover:bg-black/5 shrink-0"
          aria-label="Close"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
