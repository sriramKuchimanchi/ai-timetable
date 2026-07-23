import { useEffect, useState } from 'react';
import { CalendarDays, Plus, Trash2, AlertTriangle } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import { Select, Input } from '@/components/ui/Input';
import { Card, CardBody, CardHeader, CardTitle } from '@/components/ui/Card';
import Modal, { ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { listTimetable, createSlot, deleteSlot, checkConflict } from '@/services/timetableService';
import { listClasses } from '@/services/classService';
import { listSubjects } from '@/services/subjectService';
import { listTeachers } from '@/services/teacherService';
import { validateTimetableForm } from '@/lib/validation';
import { getErrorMessage, formatTime, classNames } from '@/lib/utils';
import { WEEKDAYS } from '@/lib/constants';

export default function AdminTimetablePage() {
  const { success, error } = useToast();
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [timetable, setTimetable] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [conflicts, setConflicts] = useState([]);
  const [form, setForm] = useState({ subjectId: '', teacherId: '', dayOfWeek: '1', startTime: '09:00', endTime: '10:00', room: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const loadMeta = () => {
    Promise.all([listClasses(), listSubjects(), listTeachers()])
      .then(([c, s, t]) => {
        setClasses(c);
        setSubjects(s);
        setTeachers(t);
        if (c.length && !selectedClass) setSelectedClass(c[0].id);
      })
      .catch((err) => error(err.message));
  };

  useEffect(() => {
    loadMeta();
  }, []);

  useEffect(() => {
    if (!selectedClass) return;
    setLoading(true);
    listTimetable({ classId: selectedClass })
      .then(setTimetable)
      .catch((err) => error(err.message))
      .finally(() => setLoading(false));
  }, [selectedClass]);

  const openCreate = () => {
    setForm({ subjectId: '', teacherId: '', dayOfWeek: '1', startTime: '09:00', endTime: '10:00', room: '' });
    setFormErrors({});
    setConflicts([]);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = validateTimetableForm({
      classId: selectedClass, subjectId: form.subjectId, teacherId: form.teacherId,
      dayOfWeek: form.dayOfWeek, startTime: form.startTime, endTime: form.endTime,
    });
    setFormErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const { classConflicts, teacherConflicts } = await checkConflict({
        classId: selectedClass,
        teacherId: form.teacherId,
        dayOfWeek: Number(form.dayOfWeek),
        startTime: form.startTime,
        endTime: form.endTime,
      });
      if (classConflicts.length || teacherConflicts.length) {
        setConflicts([...classConflicts, ...teacherConflicts]);
        setSaving(false);
        return;
      }
      await createSlot({
        class_id: selectedClass,
        subject_id: form.subjectId,
        teacher_id: form.teacherId,
        day_of_week: Number(form.dayOfWeek),
        start_time: form.startTime,
        end_time: form.endTime,
        room: form.room,
      });
      success('Timetable slot added');
      setModalOpen(false);
      listTimetable({ classId: selectedClass }).then(setTimetable);
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await deleteSlot(deleteTarget.id);
      success('Slot removed');
      setDeleteTarget(null);
      listTimetable({ classId: selectedClass }).then(setTimetable);
    } catch (err) {
      error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const slotsByDay = WEEKDAYS.reduce((acc, _, i) => {
    const dayIndex = i + 1;
    acc[dayIndex] = timetable.filter((s) => s.day_of_week === dayIndex).sort((a, b) => a.start_time.localeCompare(b.start_time));
    return acc;
  }, {});

  return (
    <div>
      <PageHeader
        title="Manage Timetable"
        subtitle="Build the weekly schedule. Conflicts are detected automatically."
        icon={CalendarDays}
        action={
          <div className="flex items-center gap-3">
            <Select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)} className="w-44">
              <option value="">Select class…</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
            <Button onClick={openCreate} disabled={!selectedClass}><Plus className="h-4 w-4" /> Add Slot</Button>
          </div>
        }
      />

      {!selectedClass ? (
        <Card><CardBody><p className="text-center text-sm text-slate-500 py-8">Select a class to view its timetable.</p></CardBody></Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {WEEKDAYS.map((day, i) => {
            const dayIndex = i + 1;
            const slots = slotsByDay[dayIndex] || [];
            return (
              <Card key={day}>
                <CardHeader>
                  <CardTitle className="text-sm">{day}</CardTitle>
                  <Badge color={slots.length ? 'sky' : 'slate'}>{slots.length}</Badge>
                </CardHeader>
                <CardBody className="!p-3 space-y-2 min-h-[120px]">
                  {slots.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-6">No classes</p>
                  ) : (
                    slots.map((s) => (
                      <div key={s.id} className="group rounded-lg bg-sky-50 ring-1 ring-sky-100 p-3">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-sky-900 truncate">{s.subject?.name}</p>
                            <p className="text-xs text-sky-700">{formatTime(s.start_time)} – {formatTime(s.end_time)}</p>
                            <p className="text-xs text-slate-500 mt-1">{s.teacher?.full_name}</p>
                            {s.room && <p className="text-xs text-slate-400">Room {s.room}</p>}
                          </div>
                          <button
                            onClick={() => setDeleteTarget(s)}
                            className="opacity-0 group-hover:opacity-100 rounded p-1 text-slate-400 hover:text-rose-600 transition-all"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Timetable Slot"
        footer={<>
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={handleSave} loading={saving}>Add Slot</Button>
        </>}
      >
        {conflicts.length > 0 && (
          <div className="mb-4 rounded-lg bg-amber-50 ring-1 ring-amber-200 p-3 flex gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <p className="text-sm font-medium text-amber-800">Scheduling conflict detected</p>
              <p className="text-xs text-amber-700 mt-1">This slot overlaps with an existing entry for the class or teacher.</p>
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select label="Subject" value={form.subjectId} onChange={(e) => setForm((f) => ({ ...f, subjectId: e.target.value }))} error={formErrors.subjectId}>
            <option value="">Select subject…</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
          <Select label="Teacher" value={form.teacherId} onChange={(e) => setForm((f) => ({ ...f, teacherId: e.target.value }))} error={formErrors.teacherId}>
            <option value="">Select teacher…</option>
            {teachers.map((t) => <option key={t.profile_id} value={t.profile_id}>{t.profile?.full_name}</option>)}
          </Select>
          <Select label="Day" value={form.dayOfWeek} onChange={(e) => setForm((f) => ({ ...f, dayOfWeek: e.target.value }))} error={formErrors.dayOfWeek}>
            {WEEKDAYS.map((d, i) => <option key={i} value={i + 1}>{d}</option>)}
          </Select>
          <Input label="Room" value={form.room} onChange={(e) => setForm((f) => ({ ...f, room: e.target.value }))} placeholder="101" />
          <Input label="Start time" type="time" value={form.startTime} onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))} error={formErrors.startTime} />
          <Input label="End time" type="time" value={form.endTime} onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))} error={formErrors.endTime} />
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Remove Slot"
        message="Remove this timetable slot?"
        confirmLabel="Remove"
      />
    </div>
  );
}
