import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, CalendarDays, ListChecks, Mail, SlidersHorizontal } from 'lucide-react';
import { createClient } from '../../../core/protocol/contract';
import {
  todoContract,
  todoFinished,
  todoTimeLabel,
  todoTimeRange,
  todoOverdue,
} from '../../todo/contract';
import { mailContract } from '../../../sjtu/mail/contract';
import { timetableContract } from '../../../sjtu/timetable/contract';
import {
  weekForDate,
  activeInWeek,
  periodBoundary,
  formatMinuteOfDay,
} from '../../../sjtu/timetable/view/timetable-format';
import { useNow } from '../../../ui/hooks/use-now';
import { useChatTabSource } from './chat-source';
const todo = createClient(todoContract, window.dela?.bridge);
const mail = createClient(mailContract, window.dela?.bridge);
const schedule = createClient(timetableContract, window.dela?.bridge);
const interval = { refetchInterval: 60000, retry: false, enabled: Boolean(window.dela) };
export function Dashboard() {
  const { navigate } = useChatTabSource();
  const now = useNow(60000),
    date = new Date(now);
  const tasks = useQuery({ ...interval, queryKey: ['sue', 'tasks'], queryFn: () => todo.state() });
  const lessons = useQuery({
    ...interval,
    queryKey: ['sue', 'lessons'],
    queryFn: async () => {
      const state = await schedule.state();
      return { state, items: state.lastSyncedAt ? await schedule.lessons(state.semester) : [] };
    },
  });
  const inbox = useQuery({
    ...interval,
    queryKey: ['sue', 'inbox'],
    queryFn: async () => {
      const s = await mail.state();
      if (!s.account) return null;
      return (await mail.folders()).find((f) => f.path.toLowerCase() === 'inbox')?.unread;
    },
  });
  const week = weekForDate(lessons.data?.state.semesterStart ?? null, date);
  const today =
    lessons.data?.items
      .filter(
        (x) => week && week > 0 && x.weekday === (date.getDay() || 7) && activeInWeek(x, week),
      )
      .sort((a, b) => a.startPeriod - b.startPeriod) ?? [];
  const time = (t: (typeof open)[number]) => (t.time ? todoTimeRange(t.time)[0] : Infinity);
  const open = (tasks.data?.items ?? []).filter((x) => !todoFinished(x, now));
  const sorted = open.sort((a, b) => time(a) - time(b));
  const style =
    'group min-w-0 rounded-2xl border border-line bg-surface p-4 text-left transition hover:border-accent focus-visible:outline-accent';
  return (
    <section className="mx-auto mb-6 max-w-3xl">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="mb-1 text-xs tracking-wider text-accent-ink">
            {date.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' })}
            {week && week > 0 && week <= 25 ? '　·　第 ' + week + ' 周' : ''}
          </p>
          <h1 className="text-2xl font-semibold tracking-tight">今日安排</h1>
        </div>
        <button
          className="flex items-center gap-2 rounded-lg bg-accent-tint px-3 py-2 text-sm text-accent-ink"
          onClick={() => navigate({ page: 'settings', section: 'providers' })}
        >
          <SlidersHorizontal size={15} />
          模型中心
        </button>
      </div>
      <div className="grid gap-3 @min-[560px]:grid-cols-2">
        <button className={style + ' self-stretch'} onClick={() => navigate({ page: 'timetable' })}>
          <span className="flex items-center gap-2 text-sm font-medium">
            <CalendarDays size={16} />
            今日课程
            <ArrowUpRight size={15} className="ml-auto text-ink-3" />
          </span>
          {today.slice(0, 3).map((l) => (
            <span key={l.id} className="mt-3 block truncate text-sm">
              <span className="mr-2 text-accent-ink">
                {formatMinuteOfDay(periodBoundary(l.startPeriod, 'start'))}
              </span>
              {l.courseName} · {l.classroom || '地点待定'}
            </span>
          ))}
          {!today.length && (
            <span className="mt-3 block text-sm text-ink-2">
              {lessons.isError
                ? '查看课表连接'
                : !lessons.data
                  ? '读取中…'
                  : !lessons.data.state.lastSyncedAt
                    ? '连接并同步课表'
                    : !week
                      ? '设置开学日期'
                      : '今天没有排课'}
            </span>
          )}
        </button>
        <div className={style}>
          <button
            className="flex w-full items-center gap-2 text-sm font-medium"
            onClick={() => navigate({ page: 'todo' })}
          >
            <ListChecks size={16} />
            待办事项 · {open.length}
            <ArrowUpRight size={15} className="ml-auto text-ink-3" />
          </button>
          {sorted.slice(0, 3).map((t) => (
            <button
              key={t.id}
              className="mt-3 flex w-full gap-2 text-left text-sm hover:text-accent-ink"
              onClick={() => navigate({ page: 'todo', todoId: t.id })}
            >
              <span className="flex-1 truncate">{t.title}</span>
              <span className={todoOverdue(t, now) ? 'text-danger' : 'text-ink-3'}>
                {todoTimeLabel(t.time)}
              </span>
            </button>
          ))}
          {!open.length && (
            <button className="mt-3 text-sm text-ink-2" onClick={() => navigate({ page: 'todo' })}>
              {tasks.isError ? '重新查看待办' : tasks.data ? '暂无待办 · 添加任务' : '读取中…'}
            </button>
          )}
        </div>
      </div>
      <button
        className="mt-3 flex w-full items-center gap-2 px-2 py-1 text-sm text-ink-2 hover:text-accent-ink"
        onClick={() => navigate({ page: 'mail' })}
      >
        <Mail size={16} />
        校园邮箱
        <span className="ml-auto">
          {inbox.isLoading
            ? '读取中…'
            : inbox.data === null
              ? '连接邮箱'
              : typeof inbox.data === 'number'
                ? inbox.data + ' 封未读'
                : '查看收件箱'}
        </span>
        <ArrowUpRight size={14} />
      </button>
    </section>
  );
}
