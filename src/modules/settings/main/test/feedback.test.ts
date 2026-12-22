import Database from 'better-sqlite3';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { provideTestHostPorts } from '../../../../core/test/host-mock';
import type { FeedbackInput } from '../../contract';
import { settingsSchema } from '../../data/schema';
import {
  feedbackHistory,
  feedbackImages,
  readFeedbackReply,
  refreshFeedback,
  submitFeedback,
} from '../feedback';

vi.mock('electron', () => ({ app: { isPackaged: true, getVersion: () => '3.4.4' } }));

let database: Database.Database;
const send = vi.fn<typeof fetch>();
beforeEach(() => {
  database = new Database(':memory:');
  for (const table of settingsSchema.tables) database.exec(table);
  provideTestHostPorts({ database: () => database });
  vi.stubGlobal('fetch', send.mockReset());
});
afterEach(() => {
  database.close();
  vi.unstubAllGlobals();
});

const draft: FeedbackInput = {
  receipt: '581addc2-d936-4524-873e-26e6c400ec05',
  type: 'bug',
  contact: 'demo@example.invalid',
  content: '切换周次后课表空白',
  images: [],
};

it('不上传反馈',async()=>{
 await expect(submitFeedback(draft)).rejects.toThrow('此社区版')
 expect(send).not.toHaveBeenCalled()
})
