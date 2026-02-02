/**
 * Permission Modal Component
 *
 * Displays permission requests for:
 * - Tool execution approval
 * - Plan approval (ExitPlanMode)
 * - User questions with options
 */

import React, { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, HelpCircle } from 'lucide-react';
import { MarkdownContent } from './MarkdownContent';
import type { PermissionRequest } from '../hooks/usePermissionRequest';

export interface PermissionModalProps {
  request: PermissionRequest | null;
  countdown: number;
  on

Approve: (answers?: Record<string, string>) => void;
  onDeny: () => void;
}

export function PermissionModal({
  request,
  countdown,
  onApprove,
  onDeny,
}: PermissionModalProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Reset answers when request changes
  useEffect(() => {
    setAnswers({});
  }, [request]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!request) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (request.type === 'question') {
          onApprove(answers);
        } else {
          onApprove();
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onDeny();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [request, answers, onApprove, onDeny]);

  if (!request) {
    return null;
  }

  const handleAnswerChange = (questionIndex: number, value: string, multiSelect: boolean) => {
    const key = `q${questionIndex}`;

    if (multiSelect) {
      // Toggle value in comma-separated list
      const currentValues = answers[key] ? answers[key].split(',') : [];
      const newValues = currentValues.includes(value)
        ? currentValues.filter((v) => v !== value)
        : [...currentValues, value];
      setAnswers({ ...answers, [key]: newValues.join(',') });
    } else {
      setAnswers({ ...answers, [key]: value });
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm"
        onClick={onDeny}
        aria-hidden="true"
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div
          className="relative w-full max-w-2xl max-h-[80vh] overflow-hidden rounded-lg border border-border bg-card shadow-lg"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="border-b border-border bg-muted px-6 py-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                {request.type === 'plan' ? (
                  <CheckCircle className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
                ) : request.type === 'question' ? (
                  <HelpCircle className="h-6 w-6 text-primary flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-6 w-6 text-warning flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <h2 className="text-lg font-semibold text-card-foreground">
                    {request.type === 'plan'
                      ? 'Plan Approval Required'
                      : request.type === 'question'
                        ? 'Input Required'
                        : 'Permission Required'}
                  </h2>
                  {request.type === 'tool' && request.toolName && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      Tool: <code className="text-xs bg-muted px-1.5 py-0.5 rounded">{request.toolName}</code>
                    </p>
                  )}
                </div>
              </div>
              <div className="text-sm font-medium text-muted-foreground">
                Auto-deny in {countdown}s
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="overflow-y-auto max-h-[calc(80vh-180px)] px-6 py-4">
            {request.type === 'plan' && (
              <div className="prose prose-sm max-w-none">
                <MarkdownContent content={request.plan || ''} />
              </div>
            )}

            {request.type === 'tool' && (
              <div>
                {/* Check if inputData has a 'plan' field for ExitPlanMode */}
                {request.toolName === 'ExitPlanMode' &&
                 request.inputData &&
                 typeof request.inputData === 'object' &&
                 'plan' in request.inputData &&
                 typeof (request.inputData as any).plan === 'string' ? (
                  <div className="prose prose-sm max-w-none">
                    <MarkdownContent content={(request.inputData as any).plan} />
                  </div>
                ) : (
                  <>
                    <div className="text-sm font-medium text-card-foreground mb-2">
                      Tool Input:
                    </div>
                    <pre className="text-xs bg-muted p-3 rounded overflow-x-auto">
                      {JSON.stringify(request.inputData, null, 2)}
                    </pre>
                  </>
                )}
              </div>
            )}

            {request.type === 'question' && request.questions && (
              <div className="space-y-6">
                {request.questions.map((q, qIndex) => (
                  <div key={qIndex} className="space-y-3">
                    <div>
                      <div className="text-sm font-medium text-card-foreground mb-1">
                        {q.question}
                      </div>
                      {q.header && (
                        <div className="text-xs text-muted-foreground">{q.header}</div>
                      )}
                    </div>

                    <div className="space-y-2">
                      {q.options.map((option, oIndex) => (
                        <label
                          key={oIndex}
                          className="flex items-start gap-3 p-3 rounded border border-border hover:bg-accent cursor-pointer transition-colors"
                        >
                          <input
                            type={q.multiSelect ? 'checkbox' : 'radio'}
                            name={`question-${qIndex}`}
                            value={option.label}
                            checked={
                              q.multiSelect
                                ? answers[`q${qIndex}`]?.split(',').includes(option.label)
                                : answers[`q${qIndex}`] === option.label
                            }
                            onChange={(e) =>
                              handleAnswerChange(qIndex, e.target.value, q.multiSelect)
                            }
                            className="mt-0.5"
                          />
                          <div className="flex-1">
                            <div className="text-sm font-medium text-card-foreground">
                              {option.label}
                            </div>
                            {option.description && (
                              <div className="text-xs text-muted-foreground mt-1">
                                {option.description}
                              </div>
                            )}
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-border bg-muted px-6 py-4 flex items-center justify-between gap-4">
            <div className="text-xs text-muted-foreground">
              Press <kbd className="px-1.5 py-0.5 bg-background rounded border border-border">Enter</kbd> to approve,{' '}
              <kbd className="px-1.5 py-0.5 bg-background rounded border border-border">Esc</kbd> to deny
            </div>
            <div className="flex gap-3">
              <button
                onClick={onDeny}
                className="btn-ghost px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                Deny
              </button>
              <button
                onClick={() => (request.type === 'question' ? onApprove(answers) : onApprove())}
                className="btn-primary px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                {request.type === 'plan' ? 'Approve Plan' : request.type === 'question' ? 'Submit' : 'Approve'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
