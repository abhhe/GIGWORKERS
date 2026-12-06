import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2 } from 'lucide-react';
import { ApiError, apiRequest } from '../../api/client';
import { WorkerLayout } from '../../components/WorkerLayout';

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
}

export function SkillAssessmentPage() {
  const [trade, setTrade] = useState('');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{
    passed: boolean;
    correct: number;
    total: number;
    scorePercent: number;
    message: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ trade: string; questions: QuizQuestion[] }>('/api/v1/skills/assessment')
      .then((res) => {
        setTrade(res.trade);
        setQuestions(res.questions);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load assessment'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await apiRequest<{
        passed: boolean;
        correct: number;
        total: number;
        scorePercent: number;
        message: string;
      }>('/api/v1/skills/assessment/submit', {
        method: 'POST',
        body: JSON.stringify({ trade, answers }),
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <WorkerLayout
      title="Trade Skill Self-Assessment"
      subtitle="Optional knowledge check to earn a Skill Quiz Passed badge on your profile."
    >
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-6 bg-white rounded-xl border border-slate-200">Loading quiz...</div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6 max-w-2xl"
        >
          <div className="flex items-center gap-2 text-indigo-700 font-semibold">
            <Award className="w-5 h-5" />
            <span>{trade} Safety &amp; Trade Knowledge Check</span>
          </div>

          {questions.map((q, idx) => (
            <div key={q.id} className="space-y-2 pb-4 border-b border-slate-100 last:border-0">
              <div className="text-sm font-medium text-slate-900">
                {idx + 1}. {q.question}
              </div>
              <div className="space-y-1.5">
                {q.options.map((opt, optIdx) => (
                  <label
                    key={optIdx}
                    className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer p-2 rounded-lg hover:bg-slate-50"
                  >
                    <input
                      type="radio"
                      name={q.id}
                      required
                      checked={answers[q.id] === optIdx}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}

          {result && (
            <div
              className={`p-4 rounded-xl border text-sm flex items-start gap-2.5 ${
                result.passed
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-amber-50 border-amber-200 text-amber-800'
              }`}
            >
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{result.message}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || Object.keys(answers).length < questions.length}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Checking...' : 'Submit Assessment'}
          </button>
        </form>
      )}
    </WorkerLayout>
  );
}
