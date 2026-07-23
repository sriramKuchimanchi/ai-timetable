import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { FullPageSpinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { getStudentByProfile } from '@/services/studentService';
import { listTimetable } from '@/services/timetableService';
import { formatTime } from '@/lib/utils';
import { WEEKDAYS } from '@/lib/constants';
import { useToast } from '@/components/ui/Toast';

export default function StudentTimetablePage() {
  const { user } = useAuth();
  const { error } = useToast();
  const [loading, setLoading] = useState(true);
  const [slots, setSlots] = useState([]);

  useEffect(() => {
    if (!user?.id) return;
    getStudentByProfile(user.id)
      .then((s) => s?.class_id ? listTimetable({ classId: s.class_id }) : [])
      .then(setSlots)
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  }, [user?.id]);

  if (loading) return <FullPageSpinner />;

  const byDay = WEEKDAYS.reduce((acc, _, i) => {
    acc[i + 1] = slots.filter((s) => s.day_of_week === i + 1).sort((a, b) => a.start_time.localeCompare(b.start_time));
    return acc;
  }, {});

  return (
    <div>
      <PageHeader title="My Timetable" subtitle="Your weekly class schedule." icon={CalendarDays} />

      {slots.length === 0 ? (
        <Card><CardBody><p className="py-8 text-center text-sm text-slate-400">No timetable available for your class yet.</p></CardBody></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {WEEKDAYS.map((day, i) => {
            const daySlots = byDay[i + 1] || [];
            return (
              <Card key={day}>
                <CardHeader>
                  <CardTitle className="text-sm">{day}</CardTitle>
                  <Badge color={daySlots.length ? 'sky' : 'slate'}>{daySlots.length}</Badge>
                </CardHeader>
                <CardBody className="!p-3 space-y-2 min-h-[120px]">
                  {daySlots.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">Free</p>
                  ) : (
                    daySlots.map((s) => (
                      <div key={s.id} className="rounded-lg bg-sky-50 ring-1 ring-sky-100 p-3">
                        <p className="text-sm font-semibold text-sky-900">{s.subject?.name}</p>
                        <p className="text-xs text-sky-700">{formatTime(s.start_time)} – {formatTime(s.end_time)}</p>
                        <p className="text-xs text-slate-500 mt-1">{s.teacher?.full_name}</p>
                        {s.room && <p className="text-xs text-slate-400">Room {s.room}</p>}
                      </div>
                    ))
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
