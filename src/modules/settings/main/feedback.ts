import { app } from 'electron';
import { z } from 'zod';
import { hostPorts } from '../../../core/ports';
import {
  feedbackStatus,
  screenshotPrefix,
  type FeedbackInput,
  type FeedbackItem,
  type FeedbackUpdate,
} from '../contract';

const receiptResponse = z.object({ id: z.int().positive() });
const statusResponse = z.array(
  receiptResponse.extend({
    status: feedbackStatus,
    reply: z.string().max(1000).default(''),
    reply_updated_at: z.int().nonnegative().default(0),
  }),
);
const day = 24 * 60 * 60 * 1000;

async function post(_path:string,_body:FormData|string):Promise<unknown>{
  throw new Error('此社区版不使用上游反馈服务。请通过 GitHub Issues 提交不含个人信息的问题。');
}

export async function submitFeedback(input: FeedbackInput) {
  const { images, receipt, type, content, contact } = input;
  const form = new FormData();
  form.append(
    'data',
    JSON.stringify({
      receipt,
      type,
      content,
      contact: contact || undefined,
      app_version: app.getVersion(),
      os: process.platform,
    }),
  );
  for (const image of images) {
    const bytes = Buffer.from(image.slice(screenshotPrefix.length), 'base64');
    form.append('image', new Blob([bytes], { type: 'image/jpeg' }), 'screenshot.jpg');
  }
  const { id } = receiptResponse.parse(await post('/api/feedback', form));
  hostPorts()
    .database()
    .prepare(
      `INSERT INTO feedback_history (id, receipt, type, content, created_at, images)
       VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(receipt) DO NOTHING`,
    )
    .run(id, receipt, type, content, Date.now(), images.length ? JSON.stringify(images) : null);
  return id;
}

export function feedbackHistory() {
  return hostPorts()
    .database()
    .prepare(
      `SELECT id, type, content, status, created_at AS createdAt, reply,
              reply_updated_at AS replyUpdatedAt, reply_read_at AS replyReadAt
       FROM feedback_history ORDER BY id DESC`,
    )
    .all() as FeedbackItem[];
}

export function feedbackImages(id: number): string[] {
  const row = hostPorts()
    .database()
    .prepare('SELECT images FROM feedback_history WHERE id = ? AND created_at > ?')
    .get(id, Date.now() - 60 * day) as { images: string | null } | undefined;
  return row?.images ? JSON.parse(row.images) : [];
}

export function readFeedbackReply({
  id,
  replyUpdatedAt,
}: Pick<FeedbackItem, 'id' | 'replyUpdatedAt'>) {
  hostPorts()
    .database()
    .prepare(
      'UPDATE feedback_history SET reply_read_at = reply_updated_at WHERE id = ? AND reply_updated_at = ?',
    )
    .run(id, replyUpdatedAt);
}

export async function refreshFeedback(includeResolved: boolean): Promise<FeedbackUpdate[]> {
  type Ticket = Pick<FeedbackItem, 'id' | 'status' | 'replyUpdatedAt'> & { receipt: string };
  const db = hostPorts().database();
  const now = Date.now();
  db.prepare(
    'UPDATE feedback_history SET images = NULL WHERE images IS NOT NULL AND created_at <= ?',
  ).run(now - 60 * day);
  const rows = db
    .prepare(
      `SELECT id, receipt, status, reply_updated_at AS replyUpdatedAt FROM feedback_history
       WHERE ? OR status <> 'resolved' OR resolved_at > ? ORDER BY id`,
    )
    .all(Number(includeResolved), now - 30 * day) as Ticket[];
  const changes: (Ticket & { next: Ticket['status']; reply: string | null; updatedAt: number })[] =
    [];
  for (let start = 0; start < rows.length; start += 50) {
    const batch = rows.slice(start, start + 50);
    const statuses = statusResponse.parse(
      await post('/api/feedback/status', JSON.stringify(batch.map((r) => r.receipt))),
    );
    for (const { id, status, reply, reply_updated_at } of statuses) {
      const ticket = batch.find((row) => row.id === id);
      if (!ticket) continue;
      const edited = reply_updated_at > ticket.replyUpdatedAt;
      if (ticket.status !== status || edited) {
        changes.push({
          ...ticket,
          next: status,
          reply: edited ? reply : null,
          updatedAt: reply_updated_at,
        });
      }
    }
  }
  if (!changes.length) return [];

  // 整批成功后再写入。只通知仍匹配刷新前状态和回复版本的记录。
  const update = db.prepare(
    `UPDATE feedback_history SET status = @next,
       resolved_at = CASE WHEN @next = 'resolved' THEN coalesce(resolved_at, @now) END,
       reply = coalesce(@reply, reply), reply_updated_at = max(reply_updated_at, @updatedAt)
     WHERE id = @id AND receipt = @receipt AND status = @status AND reply_updated_at = @replyUpdatedAt
     RETURNING id`,
  );
  return db.transaction(() => {
    const notifications: FeedbackUpdate[] = [];
    for (const change of changes) {
      if (!update.get({ ...change, now })) continue;
      const { id, next, status, reply } = change;
      if (reply || (next !== status && next !== 'pending'))
        notifications.push({ id, status: next, newReply: Boolean(reply) });
    }
    return notifications;
  })();
}
