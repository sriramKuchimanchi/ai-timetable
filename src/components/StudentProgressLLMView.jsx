import { useState, useEffect } from 'react';
import { Cpu, RefreshCw, Sparkles, CheckCircle2, Target, TrendingUp, Award, Calendar, Lightbulb } from 'lucide-react';
import Card from '@/components/ui/Card';
import StatCard from '@/components/ui/StatCard';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { BarChart, DonutChart, LineChart } from '@/components/ui/Charts';
import { calculateStudentProgressWithLLM, LLM_MODEL_NAME } from '@/services/llmProgressService';

export default function StudentProgressLLMView({ studentInfo, submissions = [] }) {
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState(null);

  const runEvaluation = async () => {
    setLoading(true);
    try {
      const result = await calculateStudentProgressWithLLM(studentInfo, submissions);
      setMetrics(result);
    } catch (e) {
      console.error('LLM calculation error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runEvaluation();
  }, [studentInfo?.id, submissions.length]);

  if (loading && !metrics) {
    return (
      <div className="p-8 text-center bg-white rounded-xl border border-slate-200 space-y-3">
        <div className="inline-flex items-center justify-center p-3 rounded-full bg-indigo-50 text-indigo-600 animate-pulse">
          <Cpu className="h-6 w-6 animate-spin" />
        </div>
        <h3 className="text-base font-semibold text-slate-800">Calculating Student Progress with {LLM_MODEL_NAME}…</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Analyzing homework history, grade trends, submission timeliness, and hint usage via <code className="font-mono bg-slate-100 px-1 py-0.5 rounded text-indigo-700">{LLM_MODEL_NAME}</code>.
        </p>
      </div>
    );
  }

  if (!metrics) return null;

  const barChartData = metrics.subjectMasteryData.map((d) => ({ label: d.name, value: d.score }));
  const lineChartData = metrics.scoreTrendData.map((d) => ({ label: d.label, value: d.score }));

  return (
    <div className="space-y-6">
      {/* Model Header Bar */}
      <div className="bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-sm border border-indigo-800/50 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
          <Cpu className="h-48 w-48 text-indigo-300" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                AI Calculated Progress
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-medium bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                model: {LLM_MODEL_NAME}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Student Academic Performance Evaluation
            </h2>
            <p className="text-xs text-slate-300">
              Evaluated on {metrics.evaluatedAt} using <code className="font-mono text-emerald-300">{LLM_MODEL_NAME}</code>.
            </p>
          </div>

          <Button
            onClick={runEvaluation}
            loading={loading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white border-none shadow-md shrink-0"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Recalculate with {LLM_MODEL_NAME}
          </Button>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Overall Academic Score"
          value={`${metrics.overallScore}%`}
          change={`${metrics.growthVelocity} from previous assessment`}
          positive={true}
          icon={Award}
        />
        <StatCard
          title="Growth Velocity"
          value={metrics.growthVelocity}
          subtitle="Learning acceleration rate"
          icon={TrendingUp}
        />
        <StatCard
          title="Academic Standing"
          value={metrics.standing}
          subtitle="Relative grade tier"
          icon={Target}
        />
        <StatCard
          title="Autonomy Index"
          value={`${metrics.independenceRate}%`}
          subtitle="Independent homework completion"
          icon={Lightbulb}
        />
      </div>

      {/* Text Findings & AI Qualitative Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LLM Executive Summary */}
        <Card className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Cpu className="h-5 w-5 text-indigo-600" />
              LLM Executive Summary
            </h3>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600">
              {LLM_MODEL_NAME}
            </span>
          </div>

          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 text-slate-700 text-sm leading-relaxed">
            {metrics.summaryText}
          </div>

          {/* Strengths & Action Items */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Key Academic Strengths
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {metrics.strengths.map((s, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-emerald-50/50 p-2 rounded-lg border border-emerald-100">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 flex items-center gap-1.5">
                <Target className="h-4 w-4 text-amber-600" />
                Recommended Focus Areas
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-600">
                {metrics.improvements.map((imp, idx) => (
                  <li key={idx} className="flex items-start gap-2 bg-amber-50/50 p-2 rounded-lg border border-amber-100">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                    <span>{imp}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

        {/* 4-Week AI Action Plan */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-indigo-600" />
              AI Study Plan
            </h3>
            <Badge variant="indigo">Actionable</Badge>
          </div>

          <div className="space-y-3">
            {metrics.studyRoadmap.map((item, idx) => (
              <div key={idx} className="border border-slate-200 rounded-xl p-3 bg-white space-y-1 hover:border-indigo-200 transition-colors">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-600">{item.week}</span>
                  <span className="text-[10px] font-medium text-slate-400 uppercase">Target Goal</span>
                </div>
                <p className="text-xs font-semibold text-slate-800">{item.focus}</p>
                <p className="text-xs text-slate-500">{item.target}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Visual Analytics & Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Subject Mastery Bar Chart */}
        <Card className="space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Subject Mastery Breakdown</h3>
            <p className="text-xs text-slate-500">Calculated percentage per subject domain</p>
          </div>
          <BarChart data={barChartData} color="#4f46e5" />
        </Card>

        {/* Score Progression Line Chart */}
        <Card className="space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Score Progression Trend</h3>
            <p className="text-xs text-slate-500">Assignment performance timeline</p>
          </div>
          <LineChart data={lineChartData} color="#059669" />
        </Card>

        {/* Autonomy & Hint Index Donut Chart */}
        <Card className="space-y-4 md:col-span-2 lg:col-span-1">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Homework Autonomy Index</h3>
            <p className="text-xs text-slate-500">Independent vs hint-assisted completion ratio</p>
          </div>
          <div className="flex justify-center pt-2">
            <DonutChart
              data={metrics.hintEfficiencyData}
              centerValue={`${metrics.independenceRate}%`}
              centerLabel="Autonomy"
            />
          </div>
        </Card>
      </div>
    </div>
  );
}
